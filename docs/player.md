# Player

The Player plays a show with its lights, either with the video or with the lights alone, and it can follow a show playing on your Jellyfin TV.

<p align="center">
  <img src="player-lights.png" alt="The Player in Lights only view with two connected Army Bombs" width="100%" />
</p>

## Open a show

Hit Play on a project in the [library](library.md). The Player opens the project's video. Use the back arrow at the top left to return to the library, or the pencil button to open the same show in the [editor](editor.md).

## Video or Lights only

Two buttons at the top switch the view. Your choice is remembered the next time you open a show.

| View | What you see | Sound |
|------|--------------|-------|
| Video | The video, with a lightstick preview in the bottom bar | Plays with the video |
| Lights only | A large lightstick preview, the show title and the playback controls | None |

Lights only does not play the video, so the sound stops in this view. Switch back to Video when you want the audio.

## Playback controls

- **Video**: play/pause, back and forward 10 s, volume and mute, and full screen are in the bottom bar.
- **Lights only**: play/pause and back and forward 10 s are in the middle of the screen.
- **Full screen**: the button in the bottom bar, or `F`. Press `F` again or use the on-screen exit control to leave.

If the video cannot load, the playback keys stop working. Switch the view or reopen the project to try again.

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / Pause |
| `←` / `→` | Back / forward 10 s |
| `,` / `.` | Lights 10 ms earlier / later (`Shift` for 50 ms) |
| `F` | Full screen |

Shortcuts with `Cmd`, `Ctrl` or `Alt` are ignored.

## Sync offset

The lights run on their own clock, so they can look early or late against the picture. Fix that with the sync offset.

- Open **Sync** in the top bar. The button shows the current offset, such as `+30 ms`, when it is not zero.
- Drag the slider between −1000 and +1000 ms, in 10 ms steps, or use the −10 ms and +10 ms buttons.
- Press `,` and `.` during playback to nudge the offset. The lights update right away.
- **Reset** sets the offset back to zero.

A positive offset makes the lights later, and a negative offset makes them earlier. A good test is a sharp flash or beat: nudge until the stick flashes on it.

The offset starts at zero each time you open a show. The one exception is when you follow a TV: the offset is saved for that TV and applied again the next time you follow it.

## Plugins

The puzzle button in the top bar shows how many plugins are connected and lists them. See [plugins.md](plugins.md).

## Follow your TV

A Jellyfin device, such as an Android TV or the Jellyfin web app, can play a show while your lights follow it. The Mac watches the device and copies play, pause, seek and video changes.

### Before you start

- Sign in to your Jellyfin server in ArmySync. The Cast button only appears after that.
- The device must have its Jellyfin app open and active. Devices that are not active do not appear in the list.

### Start from the TV

1. Play the show on the TV.
2. Open **Cast** in the Player.
3. Pick the device under **Playing now**.

The Mac loads the project that uses that Jellyfin video, and the lights follow from the TV's current position.

### Start from the Mac

1. Open a project whose video comes from Jellyfin.
2. Open **Cast** and pick a device under **Available**.

The Mac asks the device to play the video from the current position, and the lights start with it. If the device does not start within about 10 seconds, the status shows **Nothing playing**.

Devices under **Available** are disabled when the open project uses a local or YouTube video.

### Which show follows

- Lights follow a project that uses the same Jellyfin video as the TV.
- If several projects match, the Mac asks you to pick one, and it remembers the choice for that video.
- If no project matches, the status shows **No light show** and the lights stay off. Choose a project from there.
- If the TV plays a different copy of the video than the project was made with, the Player shows "Different video version" and the timing may be off.

### What the lights do

| On the TV | Lights |
|-----------|--------|
| Play | Play from the same position |
| Pause | Pause the lights |
| Seek | Jump to the new position |
| Another video | Load the matching show, or stay off if none matches |
| Stop | Show **Nothing playing** |
| Contact lost | Pause and show **Reconnecting** until the TV is back |

Play, pause and seek in the Player control the TV, not the lights. Follow mode uses Lights only, and the Video button is disabled.

Choose **Stop following** to end the session. The Player goes back to the show and view you had open before.

### How drift is handled

- The Mac checks the TV's position several times a second.
- It adjusts each report for how old it is, so the lights do not lag behind the TV.
- Small differences are ignored. If the lights drift more than about 0.1 s from the TV, they jump back into line.
- After you pause, seek or resume from the Mac, the lights wait briefly for the TV to confirm before they follow reports again.
- If the TV stops answering for about 3 seconds, the lights pause and show **Reconnecting**.

## Under the hood

- `src-tauri/src/jellyfin/follow.rs` polls the Jellyfin session list every 250 ms and sends position reports to the front end.
- `src/stores/player-store.ts` keeps the playback clock, applies the reports and holds the offset.
- `src-tauri/src/sync/` runs the lights engine, at 60 Hz while playing and 4 Hz when paused.
