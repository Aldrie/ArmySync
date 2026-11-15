# ArmySync plugins

Scripts that run outside the app and follow the show live. They connect to `ws://127.0.0.1:47475/plugin` (this Mac only) and show up in the **Plugins** section of the editor's side panel while connected.

```sh
bun plugins/led-sim/index.ts
```

## Protocol (JSON over WebSocket)

Plugin → app:

- `{ "type": "register", "name": "...", "fields": [...] }`: first message. `fields` are `number`, `select` or `toggle` (`{ key, label, type: "toggle", default: true }`) fields; the app draws them and remembers their values by plugin name.
- `{ "type": "pixels", "colors": ["#rrggbb", ...] }`: up to 1024 colors, drawn as a simulated strip under the plugin. `colors: []` hides the strip; a plugin with a preview switch sends that once when it's turned off, then stops sending.

App → plugin (after `register`, then whenever they change):

- `{ "type": "effects", "effects": [{ "from", "to", "type", "params" }] }`
- `{ "type": "transport", "playing", "songTime", "at" }`: `at` is Unix ms; the song time now is `songTime + (Date.now() - at) / 1000` while playing.
- `{ "type": "devices", "devices": [{ "id", "name", "deviceType", "delayMs" }] }`
- `{ "type": "values", "values": { "key": value } }`

Connections that send an `Origin` header (browsers) are refused.

## SDK

`sdk/armysync.ts` wraps the socket: `connect({ name, fields })` returns `frame()`, `onFrame(fps, cb)` and `pixels(colors)`. A `delayMs` number field, if declared, makes frames look ahead by that much while playing. It reconnects on its own when the app restarts.
