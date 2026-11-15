import type {
  NumberFieldDescriptor,
  SelectFieldDescriptor,
} from '../effects/types';

export interface ToggleFieldDescriptor {
  key: string;
  label: string;
  type: 'toggle';
  default: boolean;
}

export type PluginField =
  | NumberFieldDescriptor
  | SelectFieldDescriptor
  | ToggleFieldDescriptor;
export type PluginValue = number | string | boolean;
export type PluginValues = Record<string, PluginValue>;

export interface PluginInfo {
  id: number;
  name: string;
  fields: PluginField[];
}

export const PLUGIN_URL = 'ws://127.0.0.1:47475/plugin';
export const MAX_PIXELS = 1024;

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

const isOptionalNumber = (v: unknown) => v === undefined || isNumber(v);

const isText = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0;

const isOption = (v: unknown) =>
  isObject(v) && isText(v.label) && isText(v.value);

function isField(v: unknown): v is PluginField {
  if (!isObject(v) || !isText(v.key) || !isText(v.label)) return false;
  if (v.type === 'toggle') return typeof v.default === 'boolean';
  if (v.type === 'number')
    return (
      isNumber(v.default) &&
      isOptionalNumber(v.min) &&
      isOptionalNumber(v.max) &&
      isOptionalNumber(v.step)
    );
  return (
    v.type === 'select' &&
    Array.isArray(v.options) &&
    v.options.length > 0 &&
    v.options.every(isOption) &&
    isText(v.default)
  );
}

export function parseRegister(payload: unknown): PluginInfo | null {
  if (!isObject(payload)) return null;
  const { id, name, fields } = payload;
  if (!isNumber(id) || !isText(name)) return null;
  if (!Array.isArray(fields) || !fields.every(isField)) return null;
  return { id, name, fields };
}

export function parsePixels(colors: unknown): string[] | null {
  return Array.isArray(colors) &&
    colors.length <= MAX_PIXELS &&
    colors.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
    ? (colors as string[])
    : null;
}

function storedValue(field: PluginField, value: unknown): PluginValue {
  if (field.type === 'toggle')
    return typeof value === 'boolean' ? value : field.default;
  if (field.type === 'number') return isNumber(value) ? value : field.default;
  return field.options.some((o) => o.value === value)
    ? (value as string)
    : field.default;
}

export function valuesFor(
  fields: PluginField[],
  stored: unknown,
): PluginValues {
  const saved = isObject(stored) ? stored : {};
  return Object.fromEntries(
    fields.map((field) => [field.key, storedValue(field, saved[field.key])]),
  );
}
