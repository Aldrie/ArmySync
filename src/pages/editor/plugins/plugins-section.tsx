import { Puzzle } from 'lucide-react';
import { motion } from 'motion/react';

import PluginList from '../../../components/plugin-list';
import { easeOut } from '../../../lib/animations';
import { cn } from '../../../lib/cn';
import { usePluginsStore } from '../../../stores/plugins-store';
import PanelSectionHeader from '../components/panel-section-header';

interface PluginsSectionProps {
  open: boolean;
  onToggle: () => void;
}

export default function PluginsSection({
  open,
  onToggle,
}: PluginsSectionProps) {
  const count = usePluginsStore((s) => s.plugins.length);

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
          <PluginList />
        </div>
      </motion.section>
    </>
  );
}
