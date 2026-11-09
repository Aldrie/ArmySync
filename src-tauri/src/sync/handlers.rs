use serde::Deserialize;

#[derive(Debug, Clone, Copy, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum EffectType {
  Color,
  Fade,
  Flash,
  Fire,
  Blackout,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncEffect {
  pub from: f64,
  pub to: f64,
  #[serde(rename = "type")]
  pub effect_type: EffectType,
  pub params: serde_json::Value,
}

fn hex_to_rgb(hex: &str) -> [u8; 3] {
  let hex = hex.trim_start_matches('#');

  let expanded = if hex.len() <= 3 {
    hex
      .chars()
      .flat_map(|c| std::iter::repeat_n(c, 2))
      .collect::<String>()
  } else {
    hex.to_string()
  };

  if expanded.len() < 6 {
    return [0, 0, 0];
  }

  [
    u8::from_str_radix(&expanded[0..2], 16).unwrap_or(0),
    u8::from_str_radix(&expanded[2..4], 16).unwrap_or(0),
    u8::from_str_radix(&expanded[4..6], 16).unwrap_or(0),
  ]
}

pub fn rgb_to_hex(rgb: [u8; 3]) -> String {
  format!("#{:02x}{:02x}{:02x}", rgb[0], rgb[1], rgb[2])
}

fn lerp(a: f64, b: f64, t: f64) -> f64 {
  (1.0 - t) * a + t * b
}

fn handle_color(params: &serde_json::Value) -> [u8; 3] {
  hex_to_rgb(params["color"].as_str().unwrap_or("#ffffff"))
}

fn handle_fade(params: &serde_json::Value, duration: f64, current: f64) -> [u8; 3] {
  let start = hex_to_rgb(params["startColor"].as_str().unwrap_or("#ffffff"));
  let end = hex_to_rgb(params["endColor"].as_str().unwrap_or("#000000"));
  let t = if duration > 0.0 {
    (current / duration).clamp(0.0, 1.0)
  } else {
    0.0
  };

  [
    lerp(start[0] as f64, end[0] as f64, t).round() as u8,
    lerp(start[1] as f64, end[1] as f64, t).round() as u8,
    lerp(start[2] as f64, end[2] as f64, t).round() as u8,
  ]
}

fn handle_flash(params: &serde_json::Value, current: f64) -> [u8; 3] {
  let colors: Vec<&str> = params["colors"]
    .as_array()
    .map(|arr| arr.iter().filter_map(|v| v.as_str()).collect())
    .unwrap_or_else(|| vec!["#ffffff", "#000000"]);

  let bpm = params["bpm"].as_f64().unwrap_or(240.0);
  let hz = bpm / 60.0;
  let index = (current * hz).floor() as usize % colors.len().max(1);

  hex_to_rgb(colors.get(index).unwrap_or(&"#ffffff"))
}

fn mix(a: [u8; 3], b: [u8; 3], t: f64) -> [u8; 3] {
  [0, 1, 2].map(|i| lerp(a[i] as f64, b[i] as f64, t).round() as u8)
}

// Must stay bit-identical to hash in src/domains/effects/definitions/fire.ts so the preview matches the lightsticks.
fn fire_hash(n: u32) -> f64 {
  let mut x = n;
  x = (x ^ (x >> 16)).wrapping_mul(0x7feb_352d);
  x = (x ^ (x >> 15)).wrapping_mul(0x846c_a68b);
  x ^= x >> 16;
  x as f64 / 4_294_967_296.0
}

fn fire_noise(t: f64) -> f64 {
  let k = t.floor();
  let f = t - k;
  let k = k as u32;
  lerp(
    fire_hash(k),
    fire_hash(k.wrapping_add(1)),
    f * f * (3.0 - 2.0 * f),
  )
}

fn handle_fire(params: &serde_json::Value, duration: f64, current: f64) -> [u8; 3] {
  let [deep, mid, light] = match params["shade"].as_str() {
    Some("yellow") => ["#ff9900", "#ffcc00", "#ffff00"],
    Some("blue") => ["#0000ff", "#0050ff", "#00ffff"],
    Some("green") => ["#00a000", "#00ff07", "#92ff00"],
    Some("purple") => ["#3f00ff", "#8000ff", "#ff00ff"],
    _ => ["#ff1400", "#ff6600", "#ffcc00"],
  }
  .map(hex_to_rgb);
  let n = 0.65 * fire_noise(current * 12.0) + 0.35 * fire_noise(current * 29.0 + 1000.0);
  let heat = if params["mode"].as_str() == Some("steady") {
    (0.5 + (n - 0.5) * 1.2).clamp(0.0, 1.0)
  } else {
    let p = if duration > 0.0 {
      (current / duration).clamp(0.0, 1.0)
    } else {
      0.0
    };
    (1.25 * (1.0 - p).powf(1.5) + (n - 0.5) * 0.5).clamp(0.0, 1.25)
  };
  if heat <= 0.5 {
    mix(deep, mid, heat * 2.0)
  } else if heat <= 1.0 {
    mix(mid, light, (heat - 0.5) * 2.0)
  } else {
    mix(light, [255, 255, 255], (heat - 1.0) * 2.4)
  }
}

pub fn compute_color(effects: &[SyncEffect], time: f64) -> Option<[u8; 3]> {
  let effect = effects.iter().find(|e| time >= e.from && time <= e.to)?;

  let duration = effect.to - effect.from;
  let current = time - effect.from;

  let color = match effect.effect_type {
    EffectType::Color => handle_color(&effect.params),
    EffectType::Fade => handle_fade(&effect.params, duration, current),
    EffectType::Flash => handle_flash(&effect.params, current),
    EffectType::Fire => handle_fire(&effect.params, duration, current),
    EffectType::Blackout => [0, 0, 0],
  };

  Some(color)
}

#[cfg(test)]
mod tests {
  use super::*;
  use serde_json::json;

  #[test]
  fn fire_matches_the_editor_preview() {
    let burst: Vec<String> = [0.0, 0.4, 1.3, 2.9]
      .iter()
      .map(|&t| rgb_to_hex(handle_fire(&json!({}), 3.0, t)))
      .collect();
    assert_eq!(burst, ["#ffd323", "#ffc100", "#ff6400", "#ff1400"]);
    let steady: Vec<String> = [0.1, 0.77, 5.2]
      .iter()
      .map(|&t| {
        rgb_to_hex(handle_fire(
          &json!({"mode":"steady","shade":"blue"}),
          10.0,
          t,
        ))
      })
      .collect();
    assert_eq!(steady, ["#0047ff", "#0042ff", "#0030ff"]);
  }
}
