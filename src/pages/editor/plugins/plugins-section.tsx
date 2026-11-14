import { Puzzle } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';

import { PLUGIN_URL, type PluginInfo } from '../../../domains/plugins/protocol';
import { easeOut } from '../../../lib/animations';
import { cn } from '../../../lib/cn';
import { usePluginsStore } from '../../../stores/plugins-store';
import FieldRenderer from '../components/fields/field-renderer';
import PanelSectionHeader from '../components/panel-section-header';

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

  if (!colors) return null;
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
      {plugin.fields.map((field) => (
        <FieldRenderer
          key={field.key}
          field={field}
          value={values?.[field.key]}
          onChange={(key, value) =>
            setValue(plugin.id, key, value as number | string)
          }
        />
      ))}
      <PixelStrip id={plugin.id} />
    </div>
  );
}

interface PluginsSectionProps {
  open: boolean;
  onToggle: () => void;
}

export default function PluginsSection({
  open,
  onToggle,
}: PluginsSectionProps) {
  const plugins = usePluginsStore((s) => s.plugins);
  const error = usePluginsStore((s) => s.error);
  const count = plugins.length;

  return (
    <>
      <PanelSectionHeader
        title="Plugins"
        open={open}
        onToggle={onToggle}
        controls="plugins-section"
      >
        <span
          title={`${count} connected`}
          aria-label={`Plugins: ${count} connected`}
          className={cn(
            'flex items-center gap-1.5',
            count > 0 ? 'text-primary' : 'text-outline',
          )}
        >
          {count > 0 && (
            <span className="text-[11px] tabular-nums">{count}</span>
          )}
          <Puzzle className="size-3.5" />
        </span>
      </PanelSectionHeader>

      <motion.section
        id="plugins-section"
        className="flex min-h-0 basis-0 flex-col overflow-hidden"
        initial={false}
        animate={{ flexGrow: open ? 1 : 0, opacity: open ? 1 : 0 }}
        transition={easeOut}
        inert={!open}
      >
        <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto p-4">
          {error && (
            <p role="alert" className="text-xs text-error">
              Plugin server off: {error}
            </p>
          )}
          {plugins.map((plugin) => (
            <PluginCard key={plugin.id} plugin={plugin} />
          ))}
          {!error && count === 0 && (
            <div className="flex flex-col gap-2 text-[11px] text-on-surface-variant">
              <span>Run a plugin script on this Mac and it shows up here.</span>
              <span className="select-all break-all font-mono text-outline">
                {PLUGIN_URL}
              </span>
            </div>
          )}
        </div>
      </motion.section>
    </>
  );
}
