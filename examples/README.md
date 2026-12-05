# ArmySync plugins

Scripts that run outside the app and follow the show live. They connect to `ws://127.0.0.1:47475/plugin` (this Mac only) and show up in the **Plugins** section of the editor's side panel while connected.

```sh
npm install --prefix examples/led-sim
npm install --prefix examples/ble-strip
pnpm start:plugins
```

`pnpm start:plugins` runs both plugins; Ctrl+C stops both. Each keeps retrying quietly while its strip is off.

- `led-sim` also drives a real strip through an Arduino running `led-arduino/led-arduino.ino` (Adalight frames at 1 Mbaud, acked with `k`), found on the first `/dev/cu.usbserial*` or `/dev/cu.usbmodem*` port. Set **LEDs** to the strip's pixel count (max 150).
- `ble-strip` drives a Bluetooth RGB strip that shows one color at a time (ELK-BLEDOM "07" controllers named `LEDBLE*`, `7E 07 05 03 RR GG BB 10 EF` on `FFE1`). It sends at most 30 colors a second, only when the color changes.

Both render effects with `sdk/render.ts`, so the fire and brightness settings look the same on each strip.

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
