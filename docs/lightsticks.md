# Bluetooth Lightsticks

ArmySync connects to real Army Bomb lightsticks over Bluetooth and sends each connected stick the color its effects produce at the current video time.

<p align="center">
  <img src="lightsticks.png" alt="Connected lightsticks in the Player" width="100%" />
</p>

## Supported models

| Model | How it is found |
| --- | --- |
| V4 | Device name `BTS_V4` or `BBOMB-` prefix, or a V4 service |
| V3 | Device name `BTS LIGHTSTICK3` |
| SE | Device name `BTS LIGHTSTICK_SE`, or the older BTS service |
| Multi | Device name containing `multiM` |

The Devices list shows the detected model as `v4`, `v3`, `se` or `multi`.

## Connect and disconnect

Open the Devices window (titled "BLE Devices"). You can reach it from the Bluetooth sync row in the editor's Preview panel, or from the Lightsticks button in the player.

1. Turn the lightstick on and keep it close to your computer.
2. Scanning starts when the window opens. Use Scan or Stop to control it.
3. Press Connect on the device under Available. It moves to Connected.
4. A color test follows. The stick should glow purple (#8B20BD). Press Yes to finish. Press No to see a hint (usually weak batteries), then Show again to retry.
5. Press Disconnect on a connected row to release the stick.

Only recognized lightsticks are listed by default. Press "My lightstick isn't listed" to show every nearby Bluetooth device. Connecting to something that is not a lightstick fails with "That device isn't a BTS lightstick".

The lightning button on a connected row blinks the stick white three times, so you can tell which stick is which.

## Latency compensation

Each connected stick has its own latency slider in the editor's Preview panel, under Bluetooth sync. The range is 0 to 200 ms in steps of 1 ms.

- The delay is applied during playback. The stick receives the color for the time that is `delay` ms ahead, so it lights on the beat instead of late. While paused, the stick shows the color for the current frame.
- Delays are saved per device and restored the next time that stick connects.

To tune a stick, play a part of the video with a sharp change, such as a flash or a color cut. Compare the stick with the screen. If the stick lags behind, raise its delay. If it leads, lower it. Each stick and setup can need a different value.

## Preview

The Preview panel draws a simulated Army Bomb. With no stick connected it shows a V4 with a Bluetooth-off badge and a "Connect a lightstick" button. With sticks connected it draws one shape per family: V4 for V4 sticks, and the SE shape for V3, SE and Multi sticks. Two V3 sticks therefore show one SE shape.

## Reconnect

- Nothing reconnects on its own. A stick is marked as dropped when Bluetooth reports it disconnected, when the periodic connection check fails, or after five failed writes in a row.
- A dropped stick appears as "disconnected" with a Reconnect button. The player's Lightsticks button shows a red dot.
- Reconnect scans for up to 10 seconds, waiting for the stick to appear, then connects. Connecting tries up to three times. The color test runs again.
- Dismiss removes the entry from the list.

## Write rate

Colors are sent at most 30 times per second per stick. A color identical to the last one sent is not written again, so static sections send less.

## Protocol notes

For developers. Source: `src-tauri/src/ble/mod.rs`, `src-tauri/src/ble/protocol.rs`, `src/stores/ble-store.ts`.

| Model | Service | Write characteristic | Write type | Payload |
| --- | --- | --- | --- | --- |
| V4 | `0001fe01`–`0001fe06` (`-0000-1000-8000-00805f9800c4`) | First writable of `ff01`, `ff02`, `ff04`, `ff05`, `ff06`, `ff13` in that order, else the first writable one | With response | 4 bytes: `R G B T` |
| V3, Multi | `00010203-0405-0607-0809-0a0b0c0d1911` | `00010203-0405-0607-0809-0a0b0c0d2b19` | Without response | 11 bytes (below) |
| SE | Same as V3 | Same as V3 | Without response | 11 bytes (below) |

- Older packet: `01 01 0B 00 00 R G B 00 00 CS`, where `CS` is the low byte of the sum of bytes 2 to 9.
- V4 `T` is the transition byte. The app always sends `0`.
- V3 and Multi are detected by name only. Connecting to them still requires the older service and characteristic to be present.

Timing constants:

- `BLE_WRITE_HZ` = 30 (write tick of about 33 ms, with skipped ticks not caught up).
- Write timeout 1 s. Five consecutive write failures drop the device.
- Connect: up to 3 attempts, 6 s timeout each, with 400 ms and 800 ms back-off.
- Drop check: Bluetooth disconnect event, plus an `is_connected` poll every 2 s.
- Scan results are emitted at most once every 300 ms.
- Delay is clamped to 0 to 200 ms in both Rust and TypeScript. Delay is added to the playback time only while playing.

Plugins read the same connected-device list. See [plugins.md](./plugins.md). Editing and playback are covered in [editor.md](./editor.md) and [player.md](./player.md).
