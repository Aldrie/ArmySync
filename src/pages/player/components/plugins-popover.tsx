import { Puzzle } from 'lucide-react';

import PlayerPopover from './player-popover';
import PluginList from '../../../components/plugin-list';
import { usePluginsStore } from '../../../stores/plugins-store';

export default function PluginsPopover() {
  const count = usePluginsStore((s) => s.plugins.length);

  return (
    <PlayerPopover
      id="player-plugins"
      label={`Plugins, ${count} connected`}
      heading="Plugins"
      trigger={
        <>
          <Puzzle aria-hidden="true" />
          {count > 0 && count}
        </>
      }
      className="w-80"
    >
      <div className="flex flex-col gap-3 overflow-y-auto p-3">
        <h2 className="pl-1 text-[13px] font-semibold">Plugins</h2>
        <PluginList />
      </div>
    </PlayerPopover>
  );
}
