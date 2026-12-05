import noble, { type Characteristic, type Peripheral } from '@stoprocent/noble';

import { connect } from '../sdk/armysync.ts';
import {
  brightnessFields,
  render,
  type Rgb,
  toHex,
  toLeds,
} from '../sdk/render.ts';

const NAME_PREFIX = 'LEDBLE';
// Same cap as the lightsticks, so the strip doesn't crowd them on the radio.
const SEND_EVERY_MS = 1000 / 30;
const RETRY_MS = 2000;
const POWER_ON = Buffer.from([
  0x7e, 0x07, 0x04, 0xff, 0x00, 0x01, 0x02, 0x01, 0xef,
]);
const colorCommand = ([r, g, b]: number[]) =>
  Buffer.from([0x7e, 0x07, 0x05, 0x03, r, g, b, 0x10, 0xef]);

// ELK-BLEDOM "07" controllers: one color for the whole strip, written to FFE1.
function bluetooth() {
  let target: Characteristic | null = null;
  let connecting = false;
  let last = '';
  let sentAt = 0;
  let busy = false;

  const scan = () =>
    noble
      .startScanningAsync([], false)
      .catch((err: Error) => console.log(`[ble] ${err.message}`));

  const retry = () => {
    target = null;
    connecting = false;
    setTimeout(scan, RETRY_MS);
  };

  const attach = async (p: Peripheral) => {
    connecting = true;
    await noble.stopScanningAsync();
    try {
      await p.connectAsync();
      const { characteristics } =
        await p.discoverSomeServicesAndCharacteristicsAsync(['ffe0'], ['ffe1']);
      if (!characteristics[0]) throw new Error('FFE1 not found');
      await characteristics[0].writeAsync(POWER_ON, true);
      target = characteristics[0];
      last = '';
      console.log(`[ble] ${p.advertisement.localName} connected`);
      p.once('disconnect', () => {
        console.log('[ble] disconnected, retrying…');
        retry();
      });
    } catch (err) {
      console.log(`[ble] ${(err as Error).message}`);
      retry();
    }
  };

  noble.on('discover', (p: Peripheral) => {
    if (!connecting && p.advertisement.localName?.startsWith(NAME_PREFIX))
      attach(p);
  });
  noble.waitForPoweredOnAsync().then(scan);

  return (color: Rgb) => {
    const bytes = toLeds(color);
    const key = bytes.join();
    const now = Date.now();
    if (!target || busy || key === last || now - sentAt < SEND_EVERY_MS) return;
    busy = true;
    sentAt = now;
    last = key;
    target
      .writeAsync(colorCommand(bytes), true)
      .catch(() => (last = ''))
      .finally(() => (busy = false));
  };
}

const strip = bluetooth();

const plugin = connect({
  name: 'LED strip (Bluetooth)',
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
    ...brightnessFields,
  ],
});

let previewing = false;

plugin.onFrame(60, (frame) => {
  const [color] = render(frame, 1);
  strip(color);
  if (frame.values.preview !== false) {
    previewing = true;
    plugin.pixels([toHex(color)]);
  } else if (previewing) {
    previewing = false;
    plugin.pixels([]);
  }
});
