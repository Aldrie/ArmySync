import { hexToRgb, rgbToHex } from '../../../lib/color';
import { lerp } from '../../../lib/math';
import type { EffectDefinition } from '../types';

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

type Palette = [deep: string, mid: string, light: string];

export const FIRE_SHADES: Record<string, Palette> = {
  fire: ['#ff1400', '#ff6600', '#ffcc00'],
  yellow: ['#ff9900', '#ffcc00', '#ffff00'],
  blue: ['#0000ff', '#0050ff', '#00ffff'],
  green: ['#00a000', '#00ff07', '#92ff00'],
  purple: ['#3f00ff', '#8000ff', '#ff00ff'],
};

// Must stay bit-identical to fire_hash in src-tauri/src/sync/handlers.rs so the preview matches the lightsticks.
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
  return lerp(hash(k), hash(k + 1), f * f * (3 - 2 * f));
};

const flicker = (t: number) =>
  0.65 * noise(t * 12) + 0.35 * noise(t * 29 + 1000);

const mix = (a: string, b: string, t: number) => {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(
    Math.round(lerp(x.r, y.r, t)),
    Math.round(lerp(x.g, y.g, t)),
    Math.round(lerp(x.b, y.b, t)),
  );
};

const BLEND_FROM = 0.75;

// [progress, heat]: a short white flash, a long yellow burn, then orange, red and embers.
const EXPLOSION: [number, number][] = [
  [0, 1.1],
  [0.1, 1],
  [0.5, 0.85],
  [0.7, 0.45],
  [1, -1],
];

const sparkle = (t: number) => Math.max(0, noise(t * 20 + 500) * 2 - 1) * 0.35;

const explosionHeat = (p: number) => {
  const i = EXPLOSION.findIndex(([at]) => at >= p);
  if (i <= 0) return EXPLOSION[0][1];
  const [a, ha] = EXPLOSION[i - 1];
  const [b, hb] = EXPLOSION[i];
  return lerp(ha, hb, (p - a) / (b - a));
};

const ember = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(
    Math.round(r * 0.35),
    Math.round(g * 0.35),
    Math.round(b * 0.35),
  );
};

const heatToColor = (heat: number, [deep, mid, light]: Palette) => {
  if (heat < 0) return mix(ember(deep), deep, heat + 1);
  if (heat <= 0.5) return mix(deep, mid, heat * 2);
  if (heat <= 1) return mix(mid, light, (heat - 0.5) * 2);
  return mix(light, '#ffffff', (heat - 1) * 2.4);
};

// The lightsticks blend into the next effect's color (see next_start_color in handlers.rs); the editor strip never does.
export function fireColor(
  params: Record<string, unknown>,
  duration: number,
  current: number,
  next?: string,
): string {
  const palette = FIRE_SHADES[params.shade as string] ?? FIRE_SHADES.fire;
  const n = flicker(current);
  if (params.mode === 'steady')
    return heatToColor(clamp(0.5 + (n - 0.5) * 1.2, 0, 1), palette);
  const p = duration > 0 ? clamp(current / duration, 0, 1) : 0;
  const color = heatToColor(
    clamp(
      explosionHeat(p) +
        (n - 0.5) * 0.2 +
        sparkle(current) * Math.max(0, 1 - p * 2),
      -1,
      1.15,
    ),
    palette,
  );
  if (!next || p <= BLEND_FROM) return color;
  const s = (p - BLEND_FROM) / (1 - BLEND_FROM);
  return mix(color, next, s * s * (3 - 2 * s));
}

const PREVIEW_SECONDS = 2;
const STRIP_SAMPLES = 48;

export const fireDefinition: EffectDefinition = {
  type: 'fire',
  label: 'Fire',
  description: 'Flickering flames, as a burst that dies out or a steady blaze',
  icon: 'Flame',
  defaultDuration: 3,

  handler: ({ params, duration, current }) =>
    fireColor(params, duration, current),

  fields: [
    {
      key: 'mode',
      label: 'Mode',
      type: 'select',
      default: 'explosion',
      options: [
        { label: 'Explosion', value: 'explosion' },
        { label: 'Steady', value: 'steady' },
      ],
    },
    {
      key: 'shade',
      label: 'Shade',
      type: 'select',
      default: 'fire',
      options: [
        { label: 'Fire', value: 'fire' },
        { label: 'Yellow', value: 'yellow' },
        { label: 'Blue', value: 'blue' },
        { label: 'Green', value: 'green' },
        { label: 'Purple', value: 'purple' },
      ],
    },
  ],

  renderPreview: (ctx, width, height, params) => {
    for (let x = 0; x < width; x += 2) {
      ctx.fillStyle = fireColor(
        params,
        PREVIEW_SECONDS,
        (x / width) * PREVIEW_SECONDS,
      );
      ctx.fillRect(x, 0, 2, height);
    }
  },

  buildStripBackground: (params, duration) => {
    const length = duration ?? 3;
    const stops = Array.from({ length: STRIP_SAMPLES + 1 }, (_, i) => {
      const at = i / STRIP_SAMPLES;
      return `${fireColor(params, length, at * length)} ${(at * 100).toFixed(2)}%`;
    });
    return `linear-gradient(to right, ${stops.join(', ')})`;
  },
};
