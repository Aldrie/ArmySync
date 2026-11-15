import { useEffect, useId, useRef } from 'react';

import Switch from './switch';
import {
  PLUGIN_URL,
  type PluginInfo,
  type PluginValue,
  type ToggleFieldDescriptor,
} from '../domains/plugins/protocol';
import FieldRenderer from '../pages/editor/components/fields/field-renderer';
import { usePluginsStore } from '../stores/plugins-store';

const LED_PX = 4;

function PixelStrip({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const colors = usePluginsStore((s) => s.pixels[id]);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx || !colors) return;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    colors.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(i * LED_PX, 0, LED_PX - 1, LED_PX);
    });
  }, [colors]);

  if (!colors?.length) return null;
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Simulated strip, ${colors.length} LEDs`}
      width={colors.length * LED_PX}
      height={LED_PX}
      className="h-3 w-full rounded-sm bg-black [image-rendering:pixelated]"
    />
  );
}

function ToggleField({
  field,
  value,
  onChange,
}: {
  field: ToggleFieldDescriptor;
  value: PluginValue | undefined;
  onChange: (value: boolean) => void;
}) {
  const label = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <span id={label} className="text-xs text-on-surface-variant">
        {field.label}
      </span>
      <Switch
        checked={typeof value === 'boolean' ? value : field.default}
        onChange={onChange}
        labelledBy={label}
      />
    </div>
  );
}

function PluginCard({ plugin }: { plugin: PluginInfo }) {
  const values = usePluginsStore((s) => s.values[plugin.id]);
  const setValue = usePluginsStore((s) => s.setValue);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface-container p-3 shadow-raised">
      <div className="flex items-center gap-2">
        <span className="size-2 shrink-0 rounded-full bg-primary" />
        <span className="truncate text-[13px] font-medium text-on-surface">
          {plugin.name}
        </span>
      </div>
      {plugin.fields.map((field) =>
        field.type === 'toggle' ? (
          <ToggleField
            key={field.key}
            field={field}
            value={values?.[field.key]}
            onChange={(value) => setValue(plugin.id, field.key, value)}
          />
        ) : (
          <FieldRenderer
            key={field.key}
            field={field}
            value={values?.[field.key]}
            onChange={(key, value) =>
              setValue(plugin.id, key, value as PluginValue)
            }
          />
        ),
      )}
      <PixelStrip id={plugin.id} />
    </div>
  );
}

export default function PluginList() {
  const plugins = usePluginsStore((s) => s.plugins);
  const error = usePluginsStore((s) => s.error);

  return (
    <>
      {error && (
        <p role="alert" className="text-xs text-error">
          Plugin server off: {error}
        </p>
      )}
      {plugins.map((plugin) => (
        <PluginCard key={plugin.id} plugin={plugin} />
      ))}
      {!error && plugins.length === 0 && (
        <div className="flex flex-col gap-2 text-[11px] text-on-surface-variant">
          <span>Run a plugin script on this Mac and it shows up here.</span>
          <span className="select-all break-all font-mono text-outline">
            {PLUGIN_URL}
          </span>
        </div>
      )}
    </>
  );
}
