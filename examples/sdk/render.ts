import type { Effect, Field, Frame } from './armysync.ts';

export type Rgb = [number, number, number];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const BLEND_FROM = 0.75;

const hex = (value: unknown): Rgb => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(value));
  if (!m) return BLACK;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const toHex = (c: Rgb) =>
  `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

// Heat 0 = off, 0.25 ember, 0.5 deep, 0.75 mid, 1 light, 1.2 white.
const HEAT_STOPS = [0, 0.25, 0.5, 0.75, 1, 1.2];
const shade = (
  deep: Rgb,
  mid: Rgb,
  light: Rgb,
  ember = mix(BLACK, deep, 0.55),
) => [BLACK, ember, deep, mid, light, WHITE];

const SHADES: Record<string, Rgb[]> = {
  fire: shade(hex('#ff3000'), hex('#ff7800'), hex('#ffc850'), hex('#8a0800')),
  yellow: shade(hex('#ff9900'), hex('#ffcc00'), hex('#ffff00')),
  blue: shade(hex('#0000ff'), hex('#0050ff'), hex('#00ffff')),
  green: shade(hex('#00a000'), hex('#00ff07'), hex('#92ff00')),
  purple: shade(hex('#3f00ff'), hex('#8000ff'), hex('#ff00ff')),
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

// A new random value per pixel hz times a second, with no smoothing: crackles, not waves.
const crackle = (i: number, t: number, hz: number, salt: number) =>
  hash(Math.floor(t * hz) * 7919 + i * 104729 + salt);

const heatToColor = (heat: number, stops: Rgb[]): Rgb => {
  const h = clamp(heat, 0, 1.2);
  const i = Math.max(
    1,
    HEAT_STOPS.findIndex((at) => at >= h),
  );
  const [a, b] = [HEAT_STOPS[i - 1], HEAT_STOPS[i]];
  return mix(stops[i - 1], stops[i], (h - a) / (b - a));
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

// Tuned on the real strip with a burst of 0.4 s.
const FLASH_S = 0.085;
const FLASH_FADE_S = 0.05;
const FLASH_HEAT = 1.08;
const FLASH_MIX = 0.12;
const FLASH_HZ = 30;
const COMBUSTION = 0.6;
const WAVE_EVERY_S = 0.525;
const WAVE_JITTER_S = 0.5;
const WAVE_CROSS_S = 0.3375;
const WAVE = 0.27;
const WAVE_TRAIL_S = 0.2;
const FLICKER_HZ = 26;
const FLICKER = 0.2075;
const CRACKLE_HZ = 33;
const SPARK_CHANCE = 0.12;
const SPARK = 0.22;
const DIP_CHANCE = 0.1625;
const DIP = 0.35;
const DYING_FROM = 0.625;
const DIE_SPREAD = 0.6;
const TAIL_S = 0.7;

// Where a wave reaches pixel x (0..1): 0 = right, 1 = left, 2 = center out, 3 = edges in.
const waveOrder = (direction: number, x: number) =>
  [x, 1 - x, Math.abs(x - 0.5) * 2, 1 - Math.abs(x - 0.5) * 2][direction];

// Heat 0..1 left by random waves; seeded by time so preview, strip and seeks agree.
function waveHeat(t: number, x: number) {
  const now = Math.floor(t / WAVE_EVERY_S);
  let heat = 0;
  for (let k = now - 4; k <= now + 1; k++) {
    const start = k * WAVE_EVERY_S + (hash(k) - 0.5) * WAVE_JITTER_S;
    const crossing = WAVE_CROSS_S * (0.75 + hash(k + 999) * 0.5);
    const direction = Math.floor(hash(k + 7777) * 4);
    const since = t - (start + crossing * waveOrder(direction, x));
    if (since >= 0) heat = Math.max(heat, Math.exp(-since / WAVE_TRAIL_S));
  }
  return heat;
}

function combustion(i: number, x: number, t: number) {
  const flicker = (noise(t * FLICKER_HZ + i * 57.3) - 0.5) * 2 * FLICKER;
  const c = crackle(i, t, CRACKLE_HZ, 1);
  const crack = c > 1 - SPARK_CHANCE ? SPARK : c < DIP_CHANCE ? -DIP : 0;
  return COMBUSTION + waveHeat(t, x) * WAVE + flicker + crack;
}

// Burst: white flash, flickering combustion, then pixels die one by one, lingering TAIL_S past the end.
function fire(
  effect: Effect,
  time: number,
  next: Effect | null,
  count: number,
) {
  const stops = SHADES[String(effect.params.shade)] ?? SHADES.fire;
  const steady = effect.params.mode === 'steady';
  const t = time - effect.from;
  const length = effect.to - effect.from;
  const dyingFrom = length * DYING_FROM;
  const end = next ? length : length + TAIL_S;
  const blendFrom = length * BLEND_FROM;
  const blend =
    !steady && next && length > 0 && t > blendFrom
      ? clamp((t - blendFrom) / (length - blendFrom), 0, 1)
      : 0;
  const nextColor = next ? startColor(next) : BLACK;

  return Array.from({ length: count }, (_, i) => {
    const x = count > 1 ? i / (count - 1) : 0.5;
    let heat = combustion(i, x, t);
    if (!steady) {
      const flash =
        FLASH_HEAT + (crackle(i, t, FLASH_HZ, 2) - 0.5) * 2 * FLASH_MIX;
      if (t < FLASH_S) heat = flash;
      else if (t < FLASH_S + FLASH_FADE_S)
        heat = flash + (heat - flash) * ((t - FLASH_S) / FLASH_FADE_S);
      if (t > dyingFrom && end > dyingFrom) {
        const q = clamp((t - dyingFrom) / (end - dyingFrom), 0, 1);
        const alive = clamp(
          (1 - DIE_SPREAD * hash(i * 31 + 5) - q) / 0.12,
          0,
          1,
        );
        heat =
          Math.min(heat, COMBUSTION + (0.3 - COMBUSTION) * q + 0.25) * alive;
      }
    }
    const color = heatToColor(heat, stops);
    return blend > 0
      ? mix(color, nextColor, blend * blend * (3 - 2 * blend))
      : color;
  });
}

const percent = (frame: Frame, key: string, fallback: number) => {
  const value = frame.values[key];
  return (typeof value === 'number' ? value : fallback) / 100;
};

// Fire can go above 100% (clipped per channel) and the rest is dimmed, so the fire stands out.
export function render(frame: Frame, count: number): Rgb[] {
  const { effect, previous } = frame;
  const boost = (colors: Rgb[]) => {
    const k = percent(frame, 'fireBrightness', 125);
    return colors.map((c) => c.map((v) => Math.min(255, v * k)) as Rgb);
  };
  if (
    !effect &&
    previous?.type === 'fire' &&
    previous.params.mode !== 'steady' &&
    frame.time - previous.to < TAIL_S
  )
    return boost(fire(previous, frame.time, null, count));
  if (effect?.type === 'fire')
    return boost(fire(effect, frame.time, frame.next, count));
  const dimmed = percent(frame, 'otherBrightness', 80);
  const fill = (c: Rgb) => Array<Rgb>(count).fill(mix(BLACK, c, dimmed));
  if (!effect) return fill(BLACK);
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
      return fill(flashColor(effect, frame.time - effect.from));
    default:
      return fill(BLACK);
  }
}

export const brightnessFields: Field[] = [
  {
    key: 'fireBrightness',
    label: 'Fire brightness (%)',
    type: 'number',
    default: 125,
    min: 100,
    max: 150,
    step: 5,
  },
  {
    key: 'otherBrightness',
    label: 'Other effects (%)',
    type: 'number',
    default: 80,
    min: 30,
    max: 100,
    step: 5,
  },
];

// LEDs are linear and screen colors are not; without this, oranges turn yellow-white on the strip.
const GAMMA = 1.8;

export const toLeds = (c: Rgb) =>
  c.map((v) =>
    clamp(Math.round(255 * (clamp(v, 0, 255) / 255) ** GAMMA), 0, 255),
  );
