export type Field =
  | { key: string; label: string; type: 'toggle'; default: boolean }
  | {
      key: string;
      label: string;
      type: 'number';
      default: number;
      min?: number;
      max?: number;
      step?: number;
    }
  | {
      key: string;
      label: string;
      type: 'select';
      default: string;
      options: { label: string; value: string }[];
    };

export interface Effect {
  from: number;
  to: number;
  type: string;
  params: Record<string, unknown>;
}

export interface Device {
  id: string;
  name: string;
  deviceType: string;
  delayMs: number;
}

export interface Transport {
  playing: boolean;
  songTime: number;
  at: number;
}

export type Values = Record<string, number | string | boolean>;

export interface Frame {
  time: number;
  playing: boolean;
  effect: Effect | null;
  progress: number;
  next: Effect | null;
  // Last effect that ended before now, only while nothing plays (lets effects linger past their end).
  previous: Effect | null;
  values: Values;
  devices: Device[];
}

export const DEFAULT_URL = 'ws://127.0.0.1:47475/plugin';
const NEXT_GAP_S = 0.05;
const RETRY_MS = 1000;

export function effectAt(effects: Effect[], time: number) {
  const effect = effects.find((e) => time >= e.from && time <= e.to) ?? null;
  if (!effect) {
    const previous = effects.reduce<Effect | null>(
      (last, e) => (e.to < time && (!last || e.to > last.to) ? e : last),
      null,
    );
    return { effect, progress: 0, next: null, previous };
  }
  const length = effect.to - effect.from;
  const progress =
    length > 0 ? Math.min(1, Math.max(0, (time - effect.from) / length)) : 0;
  const next =
    effects
      .filter((e) => e !== effect && Math.abs(e.from - effect.to) <= NEXT_GAP_S)
      .sort((a, b) => a.from - b.from)[0] ?? null;
  return { effect, progress, next, previous: null };
}

// Looks ahead by delayMs while playing so the hardware lands on time, like the lightsticks' per-device delay.
export function songTimeAt(
  transport: Transport | null,
  now: number,
  delayMs: number,
): number {
  if (!transport) return 0;
  if (!transport.playing) return transport.songTime;
  return transport.songTime + (now - transport.at) / 1000 + delayMs / 1000;
}

export function connect({
  name,
  fields,
  url = DEFAULT_URL,
}: {
  name: string;
  fields: Field[];
  url?: string;
}) {
  let effects: Effect[] = [];
  let transport: Transport | null = null;
  let devices: Device[] = [];
  let values: Values = Object.fromEntries(
    fields.map((f) => [f.key, f.default]),
  );
  let socket: WebSocket | null = null;

  const open = () => {
    const ws = new WebSocket(url);
    ws.onopen = () => {
      socket = ws;
      console.log(`[${name}] connected to ArmySync`);
      ws.send(JSON.stringify({ type: 'register', name, fields }));
    };
    ws.onmessage = (event) => {
      const m = JSON.parse(String(event.data));
      if (m.type === 'effects') effects = m.effects;
      if (m.type === 'transport') transport = m;
      if (m.type === 'devices') devices = m.devices;
      if (m.type === 'values') values = m.values;
    };
    ws.onclose = () => {
      if (socket === ws) console.log(`[${name}] ArmySync closed, retrying…`);
      socket = null;
      setTimeout(open, RETRY_MS);
    };
  };
  open();

  const frame = (now = Date.now()): Frame => {
    const delayMs = typeof values.delayMs === 'number' ? values.delayMs : 0;
    const time = songTimeAt(transport, now, delayMs);
    return {
      time,
      playing: transport?.playing ?? false,
      ...effectAt(effects, time),
      values,
      devices,
    };
  };

  return {
    frame,
    onFrame: (fps: number, cb: (frame: Frame) => void) =>
      setInterval(() => cb(frame()), 1000 / fps),
    pixels: (colors: string[]) =>
      socket?.send(JSON.stringify({ type: 'pixels', colors })),
  };
}
