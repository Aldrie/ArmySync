import { ChevronLeft, Monitor, Pencil } from 'lucide-react';
import { useRef } from 'react';

import CastPopover from './components/cast-popover';
import PlayerLights from './components/player-lights';
import PlayerVideo from './components/player-video';
import PluginsPopover from './components/plugins-popover';
import SticksPopover from './components/sticks-popover';
import SyncPopover from './components/sync-popover';
import IconButton from '../../components/icon-button';
import { useStickColor } from '../../domains/lightstick';
import { cn } from '../../lib/cn';
import { modKey } from '../../lib/keys';
import type { PlayerMode } from '../../lib/settings';
import { useKeybind } from '../../lib/use-keybind';
import { useAppStore } from '../../stores/app-store';
import { usePlayerStore } from '../../stores/player-store';

export default function PlayerPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  useStickColor(rootRef);

  const project = usePlayerStore((s) => s.project);
  const followTitle = usePlayerStore((s) => s.follow?.title);
  const following = followTitle !== undefined;
  const closePlayer = useAppStore((s) => s.closePlayer);
  const openProject = useAppStore((s) => s.openProject);
  const mode = usePlayerStore((s) => s.mode);
  const ready = usePlayerStore((s) => s.ready);
  const setMode = usePlayerStore((s) => s.setMode);

  const plain = (run: (e: KeyboardEvent) => void) => (e: KeyboardEvent) => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) run(e);
  };
  const transport = (
    run: (s: ReturnType<typeof usePlayerStore.getState>) => void,
  ) =>
    plain(() => {
      const s = usePlayerStore.getState();
      if (!s.mediaError) run(s);
    });
  useKeybind(
    {
      Space: transport((s) => s.togglePlay()),
      ArrowLeft: transport((s) => s.seekDelta(-10)),
      ArrowRight: transport((s) => s.seekDelta(10)),
      Comma: plain((e) =>
        usePlayerStore.getState().nudgeOffset(e.shiftKey ? -50 : -10),
      ),
      Period: plain((e) =>
        usePlayerStore.getState().nudgeOffset(e.shiftKey ? 50 : 10),
      ),
    },
    { allowRange: true },
  );

  const handleEdit = () => {
    if (!project) return;
    openProject(project.id).catch((e: unknown) =>
      console.error('Failed to open project:', e),
    );
  };

  const modeButton = (
    value: PlayerMode,
    label: string,
    icon: React.ReactNode,
    disabled = false,
  ) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={mode === value}
      disabled={disabled}
      onClick={() => void setMode(value)}
      className={cn(
        'flex h-7 w-8.5 cursor-pointer items-center justify-center rounded-md transition-colors disabled:cursor-default disabled:opacity-40 [&_svg]:size-[15px]',
        mode === value
          ? 'bg-surface-highest text-on-surface shadow-raised'
          : 'text-outline hover:text-on-surface',
      )}
    >
      {icon}
    </button>
  );

  return (
    <div ref={rootRef} className="flex h-full flex-col bg-surface-dim">
      <header className="flex h-14 shrink-0 items-center gap-1 px-3.5">
        <IconButton
          size="md"
          label="Back to library"
          title={`Back to library (${modKey}W)`}
          onClick={closePlayer}
        >
          <ChevronLeft />
        </IconButton>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold text-on-surface">
          {project?.name ?? followTitle}
        </h1>
        <div
          role="group"
          aria-label="View"
          className="mr-2 flex gap-0.5 rounded-lg border border-border bg-surface-low p-0.5"
        >
          {modeButton('video', 'Video', <Monitor />, following)}
          {modeButton('lights', 'Lights only', <StickIcon />)}
        </div>
        <SticksPopover />
        <PluginsPopover />
        <SyncPopover />
        <CastPopover />
        <IconButton
          size="md"
          label="Open in editor"
          disabled={!project}
          onClick={handleEdit}
        >
          <Pencil />
        </IconButton>
      </header>

      {ready && (mode === 'video' ? <PlayerVideo /> : <PlayerLights />)}
    </div>
  );
}

function StickIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="5.5" />
      <path d="M10.5 13.5v8h3v-8" />
    </svg>
  );
}
