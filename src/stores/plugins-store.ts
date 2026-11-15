import { create } from 'zustand';

import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

import {
  parsePixels,
  parseRegister,
  type PluginInfo,
  type PluginValue,
  type PluginValues,
  valuesFor,
} from '../domains/plugins/protocol';

const STORED = 'plugins';

interface PluginsState {
  plugins: PluginInfo[];
  values: Record<number, PluginValues>;
  pixels: Record<number, string[]>;
  error: string | null;
  setValue: (id: number, key: string, value: PluginValue) => void;
}

const readStored = (): Promise<Record<string, PluginValues>> =>
  invoke<Record<string, PluginValues> | null>('read_app_json', {
    name: STORED,
  })
    .then((stored) => stored ?? {})
    .catch((e: unknown) => {
      console.error('Failed to read plugin values:', e);
      return {};
    });

const sendValues = (id: number, values: PluginValues) =>
  invoke('plugin_send', { id, message: { type: 'values', values } }).catch(
    (e: unknown) => console.error('Failed to reach the plugin:', e),
  );

export const usePluginsStore = create<PluginsState>((set, get) => ({
  plugins: [],
  values: {},
  pixels: {},
  error: null,

  setValue: (id, key, value) => {
    const plugin = get().plugins.find((p) => p.id === id);
    if (!plugin) return;
    const values = { ...get().values[id], [key]: value };
    set((state) => ({ values: { ...state.values, [id]: values } }));
    void sendValues(id, values);
    void readStored().then((stored) =>
      invoke('write_app_json', {
        name: STORED,
        value: { ...stored, [plugin.name]: values },
      }),
    );
  },
}));

const without = <T>(record: Record<number, T>, id: number) =>
  Object.fromEntries(
    Object.entries(record).filter(([key]) => Number(key) !== id),
  ) as Record<number, T>;

void invoke<string | null>('plugin_server_error').then((error) =>
  usePluginsStore.setState({ error }),
);

async function register(payload: unknown) {
  const plugin = parseRegister(payload);
  if (!plugin) return;
  const values = valuesFor(plugin.fields, (await readStored())[plugin.name]);
  usePluginsStore.setState((state) => ({
    plugins: [...state.plugins.filter((p) => p.id !== plugin.id), plugin],
    values: { ...state.values, [plugin.id]: values },
  }));
  void sendValues(plugin.id, values);
}

void listen('plugin-registered', (event) => void register(event.payload));

void listen<{ id: number; colors: unknown }>('plugin-pixels', (event) => {
  const colors = parsePixels(event.payload.colors);
  if (!colors) return;
  usePluginsStore.setState((state) => ({
    pixels: { ...state.pixels, [event.payload.id]: colors },
  }));
});

void listen<{ id: number }>('plugin-left', (event) => {
  const { id } = event.payload;
  usePluginsStore.setState((state) => ({
    plugins: state.plugins.filter((p) => p.id !== id),
    values: without(state.values, id),
    pixels: without(state.pixels, id),
  }));
});
