import { describe, expect, it } from 'vitest';

import { fireColor } from './fire';

describe('fireColor', () => {
  it('matches the Rust engine sample for sample', () => {
    expect([0, 0.4, 1.3, 2.9].map((t) => fireColor({}, 3, t))).toEqual([
      '#ffd323',
      '#ffc100',
      '#ff6400',
      '#ff1400',
    ]);
    expect(
      [0.1, 0.77, 5.2].map((t) =>
        fireColor({ mode: 'steady', shade: 'blue' }, 10, t),
      ),
    ).toEqual(['#0047ff', '#0042ff', '#0030ff']);
  });

  it('falls back to the fire shade for an unknown one', () => {
    expect(fireColor({ shade: 'nope' }, 3, 1)).toBe(fireColor({}, 3, 1));
  });
});
