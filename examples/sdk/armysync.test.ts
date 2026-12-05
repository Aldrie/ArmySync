import { describe, expect, it } from 'vitest';

import { type Effect, effectAt, songTimeAt } from './armysync';

const fire: Effect = { from: 10, to: 13, type: 'fire', params: {} };
const green: Effect = {
  from: 13.02,
  to: 15,
  type: 'color',
  params: { color: '#00ff07' },
};
const late: Effect = { from: 13.2, to: 14, type: 'blackout', params: {} };

describe('effectAt', () => {
  it('finds the effect, its progress and the one right after it', () => {
    expect(effectAt([late, green, fire], 11.5)).toEqual({
      effect: fire,
      progress: 0.5,
      next: green,
      previous: null,
    });
  });

  it('has no next when the following effect starts more than 0.05 s later', () => {
    expect(effectAt([fire, late], 12).next).toBeNull();
  });

  it('returns only the last effect that ended between effects', () => {
    expect(effectAt([late, fire, green], 20)).toEqual({
      effect: null,
      progress: 0,
      next: null,
      previous: green,
    });
    expect(effectAt([fire], 5).previous).toBeNull();
  });
});

describe('songTimeAt', () => {
  it('runs the clock and looks ahead by the delay only while playing', () => {
    const playing = { playing: true, songTime: 100, at: 1_000 };
    expect(songTimeAt(playing, 1_500, 40)).toBeCloseTo(100.54);
    const paused = { playing: false, songTime: 100, at: 1_000 };
    expect(songTimeAt(paused, 1_500, 40)).toBe(100);
    expect(songTimeAt(null, 1_500, 40)).toBe(0);
  });
});
