import { connect, type Effect, type Frame } from '../sdk/armysync';

type Rgb = [number, number, number];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const BLEND_FROM = 0.75;

const hex = (value: unknown): Rgb => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(value));
  if (!m) return BLACK;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const toHex = (c: Rgb) =>
  `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

const SHADES: Record<string, [Rgb, Rgb, Rgb]> = {
  fire: [hex('#ff1400'), hex('#ff6600'), hex('#ffcc00')],
  yellow: [hex('#ff9900'), hex('#ffcc00'), hex('#ffff00')],
  blue: [hex('#0000ff'), hex('#0050ff'), hex('#00ffff')],
  green: [hex('#00a000'), hex('#00ff07'), hex('#92ff00')],
  purple: [hex('#3f00ff'), hex('#8000ff'), hex('#ff00ff')],
};

// Same keyframes as the lightsticks' explosion so strip and sticks move together.
const EXPLOSION: [number, number][] = [
  [0, 1.1],
  [0.1, 1],
  [0.5, 0.85],
  [0.7, 0.45],
  [1, -1],
];

const explosionHeat = (p: number) => {
  const i = EXPLOSION.findIndex(([at]) => at >= p);
  if (i <= 0) return EXPLOSION[0][1];
  const [a, ha] = EXPLOSION[i - 1];
  const [b, hb] = EXPLOSION[i];
  return ha + (hb - ha) * ((p - a) / (b - a));
};

const hash = (n: number) => {
  let x = n >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};

const noise = (t: number) => {
  const k = Math.floor(t);
  const f = t - k;
  return hash(k) + (hash(k + 1) - hash(k)) * f * f * (3 - 2 * f);
};

const heatToColor = (heat: number, [deep, mid, light]: [Rgb, Rgb, Rgb]) => {
  if (heat < 0) return mix(mix(BLACK, deep, 0.35), deep, heat + 1);
  if (heat <= 0.5) return mix(deep, mid, heat * 2);
  if (heat <= 1) return mix(mid, light, (heat - 0.5) * 2);
  return mix(light, WHITE, (heat - 1) * 2.4);
};

const flashColor = (effect: Effect, current: number): Rgb => {
  const colors = Array.isArray(effect.params.colors)
    ? effect.params.colors
    : ['#ffffff', '#000000'];
  const bpm = typeof effect.params.bpm === 'number' ? effect.params.bpm : 240;
  return hex(colors[Math.floor((current * bpm) / 60) % colors.length]);
};

const startColor = (effect: Effect): Rgb => {
  switch (effect.type) {
    case 'color':
      return hex(effect.params.color);
    case 'fade':
      return hex(effect.params.startColor);
    case 'flash':
      return flashColor(effect, 0);
    case 'fire':
      return heatToColor(1, SHADES[String(effect.params.shade)] ?? SHADES.fire);
    default:
      return BLACK;
  }
};

// Flames rise from LED 0: each LED flickers on its own and cools with height.
function fire(frame: Frame, effect: Effect, count: number): Rgb[] {
  const palette = SHADES[String(effect.params.shade)] ?? SHADES.fire;
  const steady = effect.params.mode === 'steady';
  const base = steady ? 0.55 : explosionHeat(frame.progress);
  const t = frame.time;
  const blend =
    !steady && frame.next && frame.progress > BLEND_FROM
      ? (frame.progress - BLEND_FROM) / (1 - BLEND_FROM)
      : 0;
  const next = frame.next ? startColor(frame.next) : BLACK;

  return Array.from({ length: count }, (_, i) => {
    const height = count > 1 ? i / (count - 1) : 0;
    const flicker = noise(i * 0.35 - t * 9 + 1000) - 0.5;
    const heat = clamp(base - height * 0.45 + 0.2 + flicker * 0.6, -1, 1.15);
    const color = heatToColor(heat, palette);
    return blend > 0
      ? mix(color, next, blend * blend * (3 - 2 * blend))
      : color;
  });
}

function render(frame: Frame, count: number): Rgb[] {
  const { effect } = frame;
  if (!effect) return Array(count).fill(BLACK);
  const current = frame.time - effect.from;
  const fill = (c: Rgb) => Array(count).fill(c);
  switch (effect.type) {
    case 'color':
      return fill(hex(effect.params.color));
    case 'fade':
      return fill(
        mix(
          hex(effect.params.startColor),
          hex(effect.params.endColor),
          frame.progress,
        ),
      );
    case 'flash':
      return fill(flashColor(effect, current));
    case 'fire':
      return fire(frame, effect, count);
    default:
      return fill(BLACK);
  }
}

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
  ],
});

let previewing = false;

plugin.onFrame(60, (frame) => {
  const count = clamp(Math.round(Number(frame.values.leds) || 60), 1, 1024);
  const colors = render(frame, count);
  // The real strip will take `colors` here every frame; the preview is only the app's copy.
  if (frame.values.preview !== false) {
    previewing = true;
    plugin.pixels(colors.map(toHex));
  } else if (previewing) {
    previewing = false;
    plugin.pixels([]);
  }
});
