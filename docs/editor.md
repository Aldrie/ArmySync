# Editor

The Editor is where you program a light show: place effects on a timeline that runs alongside the song's video and waveform, and see what the Army Bomb will do in the preview.

<p align="center">
  <img src="image.png" alt="The editor" width="100%" />
</p>

## Layout

- **Effects sidebar (left):** the effect palette at the top, and the Properties panel for the selected effect below it. The project name is at the top, with a small dot when there are unsaved changes.
- **Video (center):** the song's video, with a controls bar underneath: undo, redo, rewind, play/pause, fast forward, mute and volume.
- **Lightstick panel (right):** a simulated Army Bomb, a frame counter and the Bluetooth sync section. Below that are the Remote and Plugins sections.
- **Timeline (bottom):** a time ruler with a zoom slider, the effect track, and the audio waveform under it.

## Adding effects

1. Drag an effect from the palette onto the effect track.
2. A dashed preview shows where it will land. Release to drop it.
3. The effect starts at the drop point and lasts its default length. It is cut short if it would run past the end of the video.
4. The new effect is selected and its Properties appear.

Effects are only added by dragging. Clicking a palette item does nothing.

## Selecting, moving and resizing

- Click an effect to select it. Click an empty part of the track to clear the selection and move the playhead there.
- Drag an effect to move it. Drag its left or right edge to change its start or end. An effect can't be shorter than 0.1 s.
- Effects stay inside the video.
- If you drop a moved or resized effect on top of another one, it jumps to the nearest free gap.

## Snapping

When you drag or resize, an edge snaps to the start or end of another effect, or to the playhead, if it is within about 6 pixels. Drops snap the same way.

## Multi-select

- **Shift-click** an effect to select everything between the last selected effect and this one.
- **Cmd-click** (Ctrl on Windows and Linux) to add or remove one effect from the selection.
- **Drag on an empty part of the track** to draw a rectangle that selects the effects it touches. Hold Shift, Cmd or Ctrl to add to the current selection.
- Dragging any selected effect moves the whole selection together. Resizing works on one effect at a time.
- Properties only appear when exactly one effect is selected.

## Copy, paste, duplicate and delete

- **Cmd+C** copies the selection.
- **Cmd+V** pastes at the playhead and keeps the spacing between the copied effects. The pasted effects become the selection.
- **Cmd+D** duplicates the selection right after its last effect. This does not use the clipboard.
- **Delete** or **Backspace** deletes the selection. The trash icon in Properties does the same for the selected effect.
- The clipboard is cleared when you leave the project.

## Undo and redo

- **Cmd+Z** undoes and **Cmd+Shift+Z** redoes. The arrow buttons in the controls bar do the same.
- Each add, move, resize, paste, delete or parameter change is one step. The editor keeps the last 10 steps.
- Undo and redo clear the selection.
- History starts fresh each time you open a project.

## Saving

- Changes save automatically about 2 seconds after your last edit.
- **Cmd+S** saves right away. The same action is under File > Save.
- The dot next to the project name shows unsaved changes and goes away once the save is done.

## Effect types

| Effect | Default length | What it does | Parameters (default) |
|--------|----------------|--------------|----------------------|
| Static Color | 5 s | One solid color for the whole effect | Color (white) |
| Color Fade | 10 s | Smooth blend from one color to another | Start color (white), End color (black) |
| Strobe / Flash | 5 s | Cycles through a list of colors, one color per beat | Colors (2 to 8; white and black), BPM (30 to 1200; 240), Tap Sync |
| Fire | 3 s | Flickering flames | Mode (Explosion or Steady), Shade (Fire, Yellow, Blue, Green or Purple) |
| Blackout | 5 s | Turns the lightstick off | None |

Each effect's Properties show a live preview of what it looks like.

### Static Color and Color Fade

- **Color Fade** blends evenly from the start color to the end color across the whole effect.

### Strobe / Flash

- Each color in the list is shown for one beat: 60 divided by the BPM, in seconds. At 240 BPM, each color lasts 0.25 s. The colors repeat in order.
- Use the **Colors** row to change a color, add one with the + button, or remove one with the small x. Click a swatch to open the color picker.
- **Tap Sync:** tap along with the music. After two taps, the BPM updates as you tap. When you stop tapping for 4 seconds, that BPM is saved to the effect.

### Fire

- **Explosion:** a bright, almost white start that burns down through the shade's colors and fades to dim embers by the end.
- **Steady:** a flickering blaze at a constant mid-level heat for the whole effect.
- **Shade** picks the color palette: Fire (the default flame colors), Yellow, Blue, Green or Purple.
- On the lightsticks, Explosion fades into the next effect's color near its end. The timeline strip does not show this blend.

## Lightstick panel

- **Preview** shows the simulated Army Bomb and the current frame number.
- **Bluetooth sync** lists the connected lightsticks, each with a latency slider from 0 to 200 ms. See [lightsticks.md](lightsticks.md).
- **Remote** lets you record effects live from your phone. See [remote.md](remote.md).
- **Plugins** lists plugins connected to the editor. See [plugins.md](plugins.md).

## Keyboard shortcuts

On Windows and Linux, use Ctrl where this table says Cmd.

| Key | Action |
|-----|--------|
| `Space` | Play / pause |
| `←` / `→` | Step back / forward. Step size depends on zoom. `Shift` for a larger step |
| `↑` / `↓` | Volume up / down |
| `Cmd+Z` | Undo |
| `Cmd+Shift+Z` | Redo |
| `Cmd+C` | Copy selection |
| `Cmd+V` | Paste at playhead |
| `Cmd+D` | Duplicate selection |
| `Delete` / `Backspace` | Delete selection |
| `Cmd+S` | Save |
| `Cmd+W` | Back to library |

The step size for `←` and `→` depends on zoom. Zoomed out, a step is several seconds. Zoomed all the way in, a step is one frame.

Zoom the timeline with Ctrl + scroll wheel, or a trackpad pinch. A plain scroll wheel moves the timeline sideways.

To go back to the library, use `Cmd+W` or the back button at the top of the sidebar. Open a project from the library. See [library.md](library.md) and [player.md](player.md) to watch a finished show.
