import { describe, expect, it } from 'vitest';

import { fireColor } from './fire';

describe('fireColor', () => {
  it('matches the Rust engine sample for sample', () => {
    expect([0, 0.4, 1.3, 2.9].map((t) => fireColor({}, 3, t))).toEqual([
      '#ffe16a',
      '#ffe786',
      '#ffd21e',
      '#780900',
    ]);
    expect(
      [0.1, 0.77, 5.2].map((t) =>
        fireColor({ mode: 'steady', shade: 'blue' }, 10, t),
      ),
    ).toEqual(['#0047ff', '#0042ff', '#0030ff']);
    expect([2, 2.4, 2.7, 3].map((t) => fireColor({}, 3, t, '#00ff07'))).toEqual(
      ['#ff6f00', '#e43a01', '#40aa05', '#00ff07'],
    );
  });

  it('falls back to the fire shade for an unknown one', () => {
    expect(fireColor({ shade: 'nope' }, 3, 1)).toBe(fireColor({}, 3, 1));
  });
});
