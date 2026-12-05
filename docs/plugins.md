# Plugins

Plugins are scripts that run outside the app and follow the show live. Use them to drive hardware the app doesn't know about, such as an LED strip, without touching the app itself.

<p align="center">
  <img src="plugins.png" alt="Two plugins connected, each with its fields and simulated strip" width="100%" />
</p>

While a plugin is connected, it shows up in the **Plugins** section of the editor's side panel and in the Player's plugins popover. There you can change its fields and watch the strip it draws.

## Running the examples

The repo ships working plugins in [`examples/`](../examples):

```sh
npm install --prefix examples/led-sim
npm install --prefix examples/ble-strip
pnpm start:plugins
```

`pnpm start:plugins` runs both plugins, and Ctrl+C stops both. Each one keeps quietly retrying while the app or its strip is off. Plugins need Node 22.18 or newer, which runs TypeScript as is. Bun won't work, because `serialport` crashes under it.

| Example | What it drives |
|---------|----------------|
| `led-sim` | A simulated strip in the app. It also drives a real addressable strip (WS2811/WS2812) through an Arduino over USB |
| `ble-strip` | A Bluetooth RGB strip that shows one color at a time (ELK-BLEDOM "07" controllers) |
| `led-arduino` | The Arduino firmware that `led-sim` talks to |

See [`examples/README.md`](../examples/README.md) for wiring and hardware notes.

## Fields

A plugin declares its own fields. The app draws them under the plugin and remembers their values by plugin name, so they survive restarts. Two field keys have special meaning:

- **`delayMs`** (number): the SDK looks ahead by this many milliseconds while the show plays, so slow hardware still lands on the beat. It works like the per-device delay of the lightsticks. To calibrate it, play a show and raise the value until the strip and the lightsticks flash together.
- **`preview`** (toggle): by convention, turning it off hides the simulated strip in the app while the real one keeps running.

## Writing a plugin

The SDK in [`examples/sdk/armysync.ts`](../examples/sdk/armysync.ts) handles the socket, the clock and reconnecting:

```ts
import { connect } from '../sdk/armysync.ts';

const plugin = connect({
  name: 'My strip',
  fields: [
    { key: 'delayMs', label: 'Delay (ms)', type: 'number', default: 0, min: 0, max: 500, step: 1 },
  ],
});

plugin.onFrame(60, (frame) => {
  // frame.effect is what plays now, frame.progress goes 0 → 1 through it
  const color = frame.effect?.type === 'color' ? String(frame.effect.params.color) : '#000000';
  plugin.pixels([color]);
});
```

`connect()` returns:

- `frame(now?)`: a snapshot of the show at that moment.
- `onFrame(fps, cb)`: calls `cb` with a fresh frame `fps` times a second.
- `pixels(colors)`: draws a simulated strip in the app.

A `Frame` has:

| Field | Meaning |
|-------|---------|
| `time` | Song time in seconds, already shifted by `delayMs` while playing |
| `playing` | Whether the show is playing |
| `effect` | The effect at `time`, or `null` |
| `progress` | 0 → 1 through `effect` |
| `next` | The effect that starts right where this one ends, if any (for blending) |
| `previous` | The last effect that ended, only while nothing plays (lets effects linger past their end) |
| `values` | Current field values |
| `devices` | Connected lightsticks: `id`, `name`, `deviceType`, `delayMs` |

### Rendering effects

[`examples/sdk/render.ts`](../examples/sdk/render.ts) turns a frame into colors the same way for every strip:

- `render(frame, count)` returns `count` colors (`[r, g, b]`, 0–255). Fire is rendered per pixel, with random waves, flicker and embers. All other effects fill the strip with one color.
- `toLeds(color)` applies gamma 1.8 for real LEDs. Use it only on hardware output, not on the preview.
- `toHex(color)` converts a color for `pixels()`.
- `brightnessFields` adds the "Fire brightness" and "Other effects" fields that `render` reads.

## Effects

Each effect has `from` and `to` (seconds), `type` and `params`:

| Type | Params |
|------|--------|
| `color` | `color` (hex) |
| `fade` | `startColor`, `endColor` (hex) |
| `flash` | `colors` (2–8 hex), `bpm` |
| `blackout` | none |
| `fire` | `mode` (`explosion` or `steady`), `shade` (`fire`, `yellow`, `blue`, `green` or `purple`) |

## Protocol

If you don't use the SDK, speak JSON over a WebSocket at `ws://127.0.0.1:47475/plugin`. The app only listens on this Mac. It refuses connections that send an `Origin` header, which keeps web pages out.

From the plugin to the app:

- `{ "type": "register", "name": "...", "fields": [...] }` must be the first message. `fields` are `number` (`key`, `label`, `default`, optional `min`, `max`, `step`), `select` (`options: [{ label, value }]`) or `toggle` (`default: true | false`).
- `{ "type": "pixels", "colors": ["#rrggbb", ...] }` draws up to 1024 colors under the plugin. `colors: []` hides the strip. A plugin with a preview switch sends that once when the switch is turned off, then stops sending.

From the app to the plugin, after `register` and then whenever something changes:

- `{ "type": "effects", "effects": [{ "from", "to", "type", "params" }] }`
- `{ "type": "transport", "playing", "songTime", "at" }`: `at` is Unix ms. While playing, the song time now is `songTime + (Date.now() - at) / 1000`.
- `{ "type": "devices", "devices": [{ "id", "name", "deviceType", "delayMs" }] }`
- `{ "type": "values", "values": { "key": value } }`
