import type { EffectInstance } from '../effects/types';

export const BORAHAE = {
  command: '#3f00ff',
  display: '#8b2cf5',
  glow: '#a55cff',
} as const;

export type PadKind = 'color' | 'strobe' | 'fade' | 'fire' | 'blackout';

export type FireMode = 'explosion' | 'steady';

export interface Pad {
  id: string;
  kind: PadKind;
  colors: string[];
  bpm?: number;
  mode?: FireMode;
  shade?: string;
}

export interface Profile {
  id: string;
  projectId: string;
  name: string;
  pads: Pad[];
  idleBlackout?: boolean;
}

export function idleBlackoutOf(profile: Profile): boolean {
  return profile.idleBlackout ?? true;
}

export function isBorahae(hex: string): boolean {
  return hex.toLowerCase() === BORAHAE.command;
}

export function displayColor(hex: string): string {
  return isBorahae(hex) ? BORAHAE.display : hex;
}

export function defaultProfile(
  projectId: string,
  id: string,
  padId: () => string,
): Profile {
  const color = (hex: string): Pad => ({
    id: padId(),
    kind: 'color',
    colors: [hex],
  });
  return {
    id,
    projectId,
    name: 'Default',
    pads: [
      color(BORAHAE.command),
      color('#ffffff'),
      color('#ff0000'),
      color('#0000ff'),
      color('#00ff00'),
      { id: padId(), kind: 'strobe', colors: ['#3f00ff', '#ffffff'], bpm: 180 },
      { id: padId(), kind: 'fade', colors: ['#0000ff', '#3f00ff'] },
      { id: padId(), kind: 'blackout', colors: [] },
    ],
    idleBlackout: true,
  };
}

const padsKey = (pads: Pad[]) =>
  JSON.stringify(pads.map(({ kind, colors, bpm }) => [kind, colors, bpm]));

export function isUntouchedDefault(profile: Profile): boolean {
  const fresh = defaultProfile(profile.projectId, profile.id, () => '');
  return (
    profile.name === fresh.name &&
    idleBlackoutOf(profile) === idleBlackoutOf(fresh) &&
    padsKey(profile.pads) === padsKey(fresh.pads)
  );
}

function effectOf(pad: Pad): Pick<EffectInstance, 'type' | 'params'> {
  switch (pad.kind) {
    case 'color':
      return { type: 'color', params: { color: pad.colors[0] } };
    case 'strobe':
      return {
        type: 'flash',
        params: { colors: [...pad.colors], bpm: pad.bpm },
      };
    case 'fade':
      return {
        type: 'fade',
        params: { startColor: pad.colors[0], endColor: pad.colors[1] },
      };
    case 'fire':
      return {
        type: 'fire',
        params: { mode: pad.mode ?? 'explosion', shade: pad.shade ?? 'fire' },
      };
    case 'blackout':
      return { type: 'blackout', params: {} };
  }
}

export function padToEffect(
  pad: Pad,
  from: number,
  to: number,
  id: string,
): EffectInstance {
  return { id, from, to, ...effectOf(pad) };
}
