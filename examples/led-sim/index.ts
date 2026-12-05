import { SerialPort } from 'serialport';

import { connect } from '../sdk/armysync.ts';
import {
  brightnessFields,
  clamp,
  render,
  type Rgb,
  toHex,
  toLeds,
} from '../sdk/render.ts';
const MAX_PIXELS = 150;
const ACK_TIMEOUT_MS = 100;
const PORT_RETRY_MS = 2000;

// Adalight frames to led-arduino.ino; the Uno resets on open and says "Ada" when ready.
function arduino() {
  let port: SerialPort | null = null;
  let ready = false;
  let sentAt = 0;

  const open = async () => {
    const found = (await SerialPort.list()).find((p) =>
      /usbserial|usbmodem/.test(p.path),
    );
    if (!found) return void setTimeout(open, PORT_RETRY_MS);
    const path = found.path.replace('/dev/tty.', '/dev/cu.');
    let boot = '';
    const p = new SerialPort({ path, baudRate: 1_000_000 }, (err) => {
      if (err) setTimeout(open, PORT_RETRY_MS);
    });
    p.on('data', (data: Buffer) => {
      const text = data.toString('latin1');
      if (!ready) {
        boot += text;
        if (!boot.includes('Ada')) return;
        ready = true;
        sentAt = 0;
        console.log(`[led] Arduino on ${path}`);
      }
      if (text.includes('k')) sentAt = 0;
    });
    p.on('error', (err) => console.log(`[led] ${err.message}`));
    p.on('close', () => {
      console.log('[led] Arduino closed, retrying…');
      port = null;
      ready = false;
      setTimeout(open, PORT_RETRY_MS);
    });
    port = p;
  };
  open();

  return (colors: Rgb[]) => {
    const now = Date.now();
    if (!port || !ready || (sentAt && now - sentAt < ACK_TIMEOUT_MS)) return;
    const n = Math.min(colors.length, MAX_PIXELS);
    const hi = (n - 1) >> 8;
    const lo = (n - 1) & 255;
    const frame = Buffer.alloc(6 + n * 3);
    frame.set([65, 100, 97, hi, lo, hi ^ lo ^ 0x55]);
    for (let i = 0; i < n; i++) frame.set(toLeds(colors[i]), 6 + i * 3);
    port.write(frame);
    sentAt = now;
  };
}

const strip = arduino();

const plugin = connect({
  name: 'LED strip (simulated)',
  fields: [
    {
      key: 'delayMs',
      label: 'Delay (ms)',
      type: 'number',
      default: 0,
      min: 0,
      max: 500,
      step: 1,
    },
    { key: 'preview', label: 'Preview', type: 'toggle', default: true },
    {
      key: 'leds',
      label: 'LEDs',
      type: 'number',
      default: 60,
      min: 1,
      max: 1024,
      step: 1,
    },
    ...brightnessFields,
  ],
});

let previewing = false;

plugin.onFrame(60, (frame) => {
  const count = clamp(Math.round(Number(frame.values.leds) || 60), 1, 1024);
  const colors = render(frame, count);
  strip(colors);
  if (frame.values.preview !== false) {
    previewing = true;
    plugin.pixels(colors.map(toHex));
  } else if (previewing) {
    previewing = false;
    plugin.pixels([]);
  }
});
