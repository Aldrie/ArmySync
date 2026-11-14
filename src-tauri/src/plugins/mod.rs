use std::collections::HashMap;
use std::io::ErrorKind;
use std::net::Ipv4Addr;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use axum::extract::ws::{Message, Utf8Bytes, WebSocket, WebSocketUpgrade};
use axum::extract::State as AxumState;
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::Router;
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::net::TcpListener;
use tokio::sync::mpsc;

use crate::ble::BleState;
use crate::remote::Transport;
use crate::sync::handlers::SyncEffect;
use crate::sync::SyncState;

const PORT: u16 = 47475;
const TICK: Duration = Duration::from_millis(50);

type Clients = Arc<Mutex<HashMap<u64, mpsc::UnboundedSender<Message>>>>;

#[derive(Default)]
pub struct PluginsState {
  clients: Clients,
  error: Mutex<Option<String>>,
}

fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
  mutex.lock().unwrap_or_else(PoisonError::into_inner)
}

fn text(value: &Value) -> Message {
  Message::Text(Utf8Bytes::from(value.to_string()))
}

fn unix_ms() -> f64 {
  SystemTime::now()
    .duration_since(UNIX_EPOCH)
    .map(|d| d.as_secs_f64() * 1000.0)
    .unwrap_or(0.0)
}

pub fn init(app: &AppHandle) {
  app.manage(PluginsState::default());
  let app = app.clone();
  tauri::async_runtime::spawn(async move {
    match TcpListener::bind((Ipv4Addr::LOCALHOST, PORT)).await {
      Ok(listener) => {
        let router = Router::new()
          .route("/plugin", get(ws_handler))
          .with_state(app);
        if let Err(e) = axum::serve(listener, router).await {
          eprintln!("[plugins] server error: {e}");
        }
      }
      Err(e) => {
        let message = match e.kind() {
          ErrorKind::AddrInUse => format!("port {PORT} busy"),
          _ => format!("plugin server failed: {e}"),
        };
        eprintln!("[plugins] {message}");
        *lock(&app.state::<PluginsState>().error) = Some(message);
      }
    }
  });
}

// Browsers always send Origin and scripts don't, so this keeps web pages off the localhost socket without a token.
fn allowed(headers: &HeaderMap) -> bool {
  !headers.contains_key(header::ORIGIN)
}

async fn ws_handler(
  ws: WebSocketUpgrade,
  headers: HeaderMap,
  AxumState(app): AxumState<AppHandle>,
) -> Response {
  if !allowed(&headers) {
    return StatusCode::FORBIDDEN.into_response();
  }
  ws.on_upgrade(move |socket| connection(socket, app))
}

fn route(raw: &str, registered: bool) -> Option<(&'static str, Value)> {
  let message: Value = serde_json::from_str(raw).ok()?;
  match message["type"].as_str()? {
    "register" => Some((
      "plugin-registered",
      json!({ "name": message["name"], "fields": message["fields"] }),
    )),
    "pixels" if registered => Some(("plugin-pixels", json!({ "colors": message["colors"] }))),
    _ => None,
  }
}

#[derive(Default)]
struct Feed {
  transport: Transport,
  effects: Option<Arc<Vec<SyncEffect>>>,
  devices: Option<Value>,
}

impl Feed {
  fn updates(&mut self, app: &AppHandle) -> Vec<Value> {
    let mut out = Vec::new();

    if let Some(sync) = app.try_state::<SyncState>() {
      let (playing, time, effects) = sync.read_playback();
      let at = unix_ms();
      if self.transport.changed(playing, time, at) {
        out.push(json!({ "type": "transport", "playing": playing, "songTime": time, "at": at }));
      }
      if !self
        .effects
        .as_ref()
        .is_some_and(|last| Arc::ptr_eq(last, &effects))
      {
        out.push(json!({ "type": "effects", "effects": &*effects }));
        self.effects = Some(effects);
      }
    }

    if let Some(devices) = device_list(app) {
      if self.devices.as_ref() != Some(&devices) {
        out.push(json!({ "type": "devices", "devices": devices }));
        self.devices = Some(devices);
      }
    }

    out
  }
}

fn device_list(app: &AppHandle) -> Option<Value> {
  let ble = app.try_state::<tokio::sync::Mutex<BleState>>()?;
  let list = ble.try_lock().ok()?.device_list()?;
  let mut devices: Vec<Value> = list
    .into_iter()
    .map(|(info, delay_ms)| {
      let mut device = serde_json::to_value(info).unwrap_or_default();
      device["delayMs"] = delay_ms.into();
      device
    })
    .collect();
  devices.sort_by(|a, b| a["id"].as_str().cmp(&b["id"].as_str()));
  Some(Value::Array(devices))
}

async fn connection(mut socket: WebSocket, app: AppHandle) {
  static NEXT_ID: AtomicU64 = AtomicU64::new(1);
  let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
  let (tx, mut rx) = mpsc::unbounded_channel();
  let clients = app.state::<PluginsState>().clients.clone();
  lock(&clients).insert(id, tx);

  let mut feed: Option<Feed> = None;
  let mut ticker = tokio::time::interval(TICK);

  'conn: loop {
    tokio::select! {
      Some(message) = rx.recv() => {
        if socket.send(message).await.is_err() {
          break;
        }
      }
      incoming = socket.recv() => match incoming {
        Some(Ok(Message::Text(raw))) => {
          if let Some((event, mut payload)) = route(&raw, feed.is_some()) {
            if event == "plugin-registered" {
              feed = Some(Feed::default());
            }
            payload["id"] = id.into();
            let _ = app.emit(event, payload);
          }
        }
        Some(Ok(Message::Close(_))) | Some(Err(_)) | None => break,
        Some(Ok(_)) => {}
      },
      _ = ticker.tick() => {
        let Some(feed) = feed.as_mut() else { continue };
        for update in feed.updates(&app) {
          if socket.send(text(&update)).await.is_err() {
            break 'conn;
          }
        }
      }
    }
  }

  lock(&clients).remove(&id);
  if feed.is_some() {
    let _ = app.emit("plugin-left", json!({ "id": id }));
  }
}

#[tauri::command]
pub fn plugin_send(id: u64, message: Value, state: State<'_, PluginsState>) {
  if let Some(tx) = lock(&state.clients).get(&id) {
    let _ = tx.send(text(&message));
  }
}

#[tauri::command]
pub fn plugin_server_error(state: State<'_, PluginsState>) -> Option<String> {
  lock(&state.error).clone()
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn rejects_browser_origin() {
    let mut headers = HeaderMap::new();
    assert!(allowed(&headers));
    headers.insert(header::ORIGIN, "http://evil.example".parse().unwrap());
    assert!(!allowed(&headers));
  }

  #[test]
  fn ignores_messages_before_register() {
    let pixels = r##"{"type":"pixels","colors":["#ff0000"]}"##;
    assert!(route(pixels, false).is_none());
    assert_eq!(
      route(pixels, true),
      Some(("plugin-pixels", json!({ "colors": ["#ff0000"] })))
    );
    assert!(route("not json", true).is_none());
    assert!(route(r#"{"type":"seek"}"#, true).is_none());
  }

  #[test]
  fn relays_register_with_name_and_fields() {
    let raw = r#"{"type":"register","name":"Fita","fields":[{"key":"delayMs"}]}"#;
    assert_eq!(
      route(raw, false),
      Some((
        "plugin-registered",
        json!({ "name": "Fita", "fields": [{ "key": "delayMs" }] })
      ))
    );
  }
}
