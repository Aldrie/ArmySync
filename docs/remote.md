# Phone Remote

The Phone Remote turns your phone into a controller for the show: hold colored pads to record light effects while the video plays, scrub the timeline, and fine-tune timing. Everything you record lands in the editor on your Mac.

<p align="center">
  <img src="remote.png" alt="The phone remote recording a fire effect" width="100%" />
</p>

## Before you start

- Your phone and the Mac must be on the same Wi-Fi network.
- Open a project in the editor first. The remote needs a project to send effects to.
- If macOS asks, allow incoming connections for ArmySync.

## Open the remote on your phone

1. In the editor, open the lightstick panel and find the **Remote** section.
2. Turn on **Phone remote**. The Mac shows a QR code and the address. The status reads "Waiting for phone".
3. Scan the QR code with your phone camera and open the link.
4. Tap **Enter fullscreen**. The page asks for landscape. If the browser cannot go fullscreen, the button reads **Continue** and you turn the phone sideways yourself.
5. When the phone connects, the Mac shows "Connected".

If you turn the remote off and on again, the QR code changes and the old link stops working. The phone then shows "Scan the QR code again". If the connection drops, the phone shows a red "Reconnecting…" bar and retries every second.

## Screens

The phone has four screens:

- **Live**: the main screen. A grid of pads from the active profile.
- **Timeline**: scrubbing, transport, and undo.
- **Edit pads**: change, add, reorder, and remove pads. Opened with the pencil button.
- **Calibrate delay**: measure and adjust timing. Opened with **Calibrate** on the Timeline screen.

The top bar on Live and Timeline has the **Live** and **Timeline** tabs, the pencil button, and the profile chip.

## Record effects live

1. Start playback. Recording only happens while the video plays.
2. Hold a pad with your finger. The effect runs while you hold it.
3. Release the pad to stop it.

- The Live header shows **REC** while playing and **Paused** otherwise.
- If you hold several pads, the last one you pressed is active. Its number badge and white border show it. When you release it, the previous pad takes over.
- Releasing all pads during playback records blackout, if **Release = blackout** is on (the default). If it is off, the gap is left empty.
- Changes are timed back by your delay setting (see Calibrate delay).
- Runs shorter than 1/30 s are dropped.

### Pad types

- **Color**: one solid color while you hold.
- **Strobe**: alternates two colors at a speed of 30 to 600 BPM (default 180).
- **Fade**: goes from a start color to an end color over the time you hold.
- **Fire**: see below.
- **Blackout**: turns the light off while you hold.

### Fire pad

Fire has two modes and five shades (Fire, Yellow, Blue, Green, Purple).

- **Explosion**: bursts and burns down over the time you hold.
- **Steady**: flickers until you let go.

Set the mode and shade in Edit pads, then open the pad editor.

## Start with the sync countdown

1. On the Timeline screen, tap **3 s** (or tap a pad while paused with auto-play on).
2. A 3-second overlay reads "Syncing with the computer". The Mac starts after the countdown.
3. You can touch the first pad during the countdown. Its timing counts from the start.
4. Tap **Cancel** to stop the countdown and stay paused.

**Auto-play on first tap** is on by default. Turn it off on the Timeline screen if you want taps to never start playback.

## Scrub the timeline

On the Timeline screen:

1. Drag the strip with one finger. Drag left to move forward, right to move back.
2. Pick **Fine**, **Normal**, or **Fast** to change how far the strip moves per cm of drag.
3. Use the eight fine-jump buttons: -1 s, -1/2 s, -1/4 s, -15 ms, +15 ms, +1/4 s, +1/2 s, +1 s.
4. Read the status pill: **Connecting…**, **Connected**, or **Offline**.

Colored bars on the strip show the effects already in the editor.

## Undo a take

Tap **Retake** on Live, or **Undo take** on Timeline. This removes the last take on the Mac and moves the playhead back to where it started. If a take is still being recorded, it is discarded. The button is disabled until you have made a take.

## Calibrate delay

Calibration measures how late your taps and the Mac's output are compared to each other, so recorded pads line up with the show.

1. Tap **Calibrate** on the Timeline screen.
2. Pick a reference:
   - **By sound**: listen to the click from the Mac. Use the same headphones or speakers as the show.
   - **By image**: watch the white flash on the Mac screen.
3. Tap **Start**. About a second later, the Mac plays 4 warm-up beats, then 16 beats 0.6 s apart.
4. Tap anywhere on the phone with each beat after the warm-up. Taps during warm-up are ignored.
5. The result appears as "Your delay ... spread ...". It needs at least 4 usable taps. A smaller spread means steadier taps.
6. Tap **Apply** to save the delay and return to Timeline. Tap **Back** to leave without saving. Tap **Restart** to run it again.

To nudge the delay by hand, use the **-** and **+** buttons in the calibration header. Each tap changes it by 1 ms. Hold to go faster. The delay range is -500 to +500 ms. Changes are saved as you make them.

The delay is stored on the Mac and shared by all projects.

## Profiles

A profile is a named set of pads. Each project starts with a Default profile: five color pads, a strobe, a fade, and a blackout.

1. Tap the profile chip (color swatches and name) to open **Profiles**.
2. Choose **This project** or **All** to see profiles from other projects.
3. Tap a profile to make it active. Picking a profile from another project copies it into this one.
4. To rename, tap the pencil. Press Enter to save or Escape to cancel. Names can be up to 40 characters.
5. To delete, swipe a row left and tap **Delete**. Deleting the active profile switches to this project's default profile.
6. **Duplicate current** copies the active profile as "<name> copy". **New profile** creates a Default-style profile named "New profile".

Profiles are saved on the Mac and sent to the phone when it connects.

## Edit pads

1. Tap the pencil button to open **Edit pads**.
2. Drag the handle at the top left of a pad to reorder.
3. Tap the pencil at the bottom right of a pad to edit it. Tap **+** to add one.
4. Use the **Release = blackout** switch to choose what a release records.
5. Tap **Done** to return to Live.

In the pad editor:

- Pick a type (Color, Strobe, Fade, Fire, or Blackout).
- Pick a color from the swatches, or use the custom picker or hex field.
- Strobe and Fade have two color slots. Tap a slot to choose which one to edit.
- **Remove** appears only for existing pads. **Cancel** and **Save** close the editor.

## How takes land in the editor

- Each pad change is sent to the Mac as you go. The Mac adds it to the timeline as an effect. Where a new effect overlaps an existing one, the old one is cut.
- Each recording session is one undo step in the editor. **Undo take** on the phone undoes that step on the Mac.
- The editor pushes its effects back to the phone, so the Timeline strip stays current.
- If the connection drops, takes are kept on the phone for up to 24 hours and sent again when it reconnects to the same project.
- If no project is open on the Mac, the phone shows "No project is open on the Mac."
- When the video ends, playback stops.

Edits made from the phone are saved with the project like other editor changes. See [editor.md](./editor.md) for the editor, [lightsticks.md](./lightsticks.md) for the lightstick panel, [player.md](./player.md) for playback, and [library.md](./library.md) for projects.

## Under the hood

- While the remote is on, the Mac runs a small web server on a fixed port of your local network. The phone page is served from it.
- The QR link includes a random token. The token changes each time you turn the remote on. The server rejects connections without the current token.
- Phone and Mac exchange JSON messages over a WebSocket. The phone measures the clock offset with ping messages and uses the most reliable recent sample.
- The Mac holds the project. The phone sends takes, and the Mac applies them.
