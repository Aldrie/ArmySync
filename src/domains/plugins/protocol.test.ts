import { describe, expect, it } from 'vitest';

import {
  MAX_PIXELS,
  parsePixels,
  parseRegister,
  type PluginField,
  valuesFor,
} from './protocol';

const delay: PluginField = {
  key: 'delayMs',
  label: 'Delay (ms)',
  type: 'number',
  default: 0,
  min: 0,
  max: 500,
};
const mode: PluginField = {
  key: 'mode',
  label: 'Mode',
  type: 'select',
  default: 'bar',
  options: [
    { label: 'Bar', value: 'bar' },
    { label: 'Ring', value: 'ring' },
  ],
};

const preview: PluginField = {
  key: 'preview',
  label: 'Preview',
  type: 'toggle',
  default: true,
};

describe('parseRegister', () => {
  it('accepts a toggle field', () => {
    expect(
      parseRegister({ id: 1, name: 'Strip', fields: [preview] })?.fields,
    ).toEqual([preview]);
    expect(
      parseRegister({
        id: 1,
        name: 'Strip',
        fields: [{ ...preview, default: 'yes' }],
      }),
    ).toBeNull();
  });

  it('accepts number and select fields', () => {
    expect(
      parseRegister({ id: 3, name: 'Strip', fields: [delay, mode] }),
    ).toEqual({ id: 3, name: 'Strip', fields: [delay, mode] });
  });

  it.each([
    ['no name', { id: 1, name: '', fields: [] }],
    ['fields not a list', { id: 1, name: 'x', fields: null }],
    [
      'unknown field type',
      { id: 1, name: 'x', fields: [{ ...delay, type: 'color' }] },
    ],
    [
      'number without default',
      { id: 1, name: 'x', fields: [{ ...delay, default: 'a' }] },
    ],
    [
      'select without options',
      { id: 1, name: 'x', fields: [{ ...mode, options: [] }] },
    ],
  ])('rejects %s', (_, payload) => {
    expect(parseRegister(payload)).toBeNull();
  });
});

describe('parsePixels', () => {
  it('keeps a list of hex colors', () => {
    expect(parsePixels(['#ff6600', '#FFCC00'])).toEqual(['#ff6600', '#FFCC00']);
  });

  it('rejects bad colors and oversized strips', () => {
    expect(parsePixels(['#fff'])).toBeNull();
    expect(parsePixels('#ff0000')).toBeNull();
    expect(parsePixels(Array(MAX_PIXELS + 1).fill('#000000'))).toBeNull();
  });
});

describe('valuesFor', () => {
  it('uses stored values that fit and defaults for the rest', () => {
    expect(
      valuesFor([delay, mode], { delayMs: 40, mode: 'ring', gone: 1 }),
    ).toEqual({ delayMs: 40, mode: 'ring' });
    expect(valuesFor([delay, mode], { delayMs: '40', mode: 'laser' })).toEqual({
      delayMs: 0,
      mode: 'bar',
    });
    expect(valuesFor([delay], undefined)).toEqual({ delayMs: 0 });
    expect(valuesFor([preview], { preview: false })).toEqual({
      preview: false,
    });
    expect(valuesFor([preview], { preview: 0 })).toEqual({ preview: true });
  });
});
