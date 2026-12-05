# Plugin examples

Working plugins for ArmySync. To learn how plugins work and how to write your own, see [docs/plugins.md](../docs/plugins.md).

```sh
npm install --prefix examples/led-sim
npm install --prefix examples/ble-strip
pnpm start:plugins
```

| Folder | What it is |
|--------|------------|
| `sdk/` | `armysync.ts` (connection and clock) and `render.ts` (effects → colors, shared by both strips) |
| `led-sim/` | Simulated strip in the app, plus a real addressable strip through an Arduino |
| `led-arduino/` | Arduino firmware for `led-sim` |
| `ble-strip/` | Bluetooth RGB strip, one color at a time |

## Addressable strip through an Arduino (`led-sim` + `led-arduino`)

Tested with a 12 V WS2811 strip (3 LEDs per pixel, 400 kHz, BRG color order) and an Arduino Uno clone.

**Wiring**

- Power supply **+** → strip **12V**
- Power supply **−** → strip **GND** *and* Arduino **GND** (split this wire: the grounds must be shared)
- Arduino **pin 6** → strip **DIN** (a 330 Ω resistor in series is recommended)
- Arduino → Mac over USB (powers the board and carries the frames)

Never power the strip from the Arduino's 5V pin.

**Firmware**

```sh
brew install arduino-cli
arduino-cli core install arduino:avr
arduino-cli lib install FastLED
cd examples/led-arduino
arduino-cli compile --upload -p /dev/cu.usbserial-XXXX --fqbn arduino:avr:uno .
```

If your strip is a different chip or color order, change `WS2811_400` and `BRG` in `led-arduino.ino`. The sketch takes up to 150 pixels (`MAX_LEDS`).

**How it talks**

The plugin finds the first `/dev/cu.usbserial*` or `/dev/cu.usbmodem*` port, so the port name can change between USB sockets. It sends Adalight frames (`Ada`, count, checksum, RGB bytes) at 1 Mbaud. The firmware answers `k` after each `show()`. While FastLED writes to the strip, it turns interrupts off and drops incoming serial bytes, so the plugin waits for that ack before it sends the next frame.

In the app, set **LEDs** to the strip's pixel count (not its LED count) and tune **Delay** until the strip lands with the lightsticks.

## Bluetooth RGB strip (`ble-strip`)

For cheap RGB strips driven by ELK-BLEDOM "07" controllers, which advertise as `LEDBLE*`. The whole strip shows one color, so fire becomes a single flickering color.

- Connects to the first `LEDBLE*` device it sees and reconnects when the device drops.
- Writes `7E 07 05 03 RR GG BB 10 EF` without response to characteristic `FFE1` (service `FFE0`), after a power-on `7E 07 04 FF 00 01 02 01 EF`.
- Sends at most 30 colors a second, and only when the color changes. The lightsticks use the same cap, so the strip doesn't crowd them on the radio.

On macOS, the first run asks for Bluetooth permission for your terminal app.
