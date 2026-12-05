# Library

The Library is the home screen where you create, open, play and organize your songs. Each song (a project) pairs one video or audio file with its lightstick effects.

<p align="center">
  <img src="library.png" alt="The library with playlists" width="100%" />
</p>

## Create a project

1. Click **New Project**.
2. Enter a **Name**. For Jellyfin videos, the name is filled in from the video title if you leave it empty.
3. Choose a **Source** tab:
   - **Video** or **Audio**: click the field to browse for a file. Video accepts MP4, MOV and M4V. Audio accepts M4A, MP3, AAC and WAV. Other formats, such as MKV, are not accepted.
   - **YouTube**: paste a link that starts with `https://`.
   - **Jellyfin**: see [Jellyfin](#jellyfin) below.
4. Click **Create Project**. The project opens in the editor.

Local files are copied into the project, so you can move or delete the original afterwards.

If creation fails, the partial project is removed and the error is shown in the dialog.

### YouTube

- The video is downloaded into the project. It is saved as an MP4 file.
- Only the single video is downloaded, even if the link points into a playlist.
- The [yt-dlp](https://github.com/yt-dlp/yt-dlp) command must be installed and available to the app. Without it, creation fails with an error.
- While downloading, the button reads "Downloading...".

## Jellyfin

Jellyfin videos are streamed from your server and never downloaded. The project only stores a reference to the item on your server.

### Connect

1. In the **Jellyfin** tab, enter your server address and click **Connect**.
2. If the server supports Quick Connect, a code appears. Approve it in Jellyfin (profile menu, then Quick Connect).
3. If Quick Connect is not available, or you prefer it, click **Sign in with password instead** and enter your username and password.

Servers older than Jellyfin 10.10 show a warning and may not work.

### Pick a video

- With an empty search box, the list shows music videos sorted by name.
- Type to search movies, episodes, music videos, videos and audio.
- Click a result to select it. Click it again to clear the selection.
- If the item has more than one version (for example 720p and 1080p), choose one in **Version**.
- A result marked "Already used by" shows which projects already use it. This is only a hint.

Use **Sign out** in the Jellyfin tab to disconnect the app from your server.

## Play and manage projects

The home screen lists your projects, newest first by last save. Each row shows the name, how long ago it changed, and an icon. The Jellyfin icon marks projects that stream from a server.

- Click a row to open the project in the editor.
- Hover over a row to see its actions:
  - **Play** opens the project in the Player. See [player.md](player.md).
  - **Add to playlist** opens a checklist of your playlists.
  - **Remove from playlist** appears only while you are viewing a playlist.
  - **Delete project** asks for confirmation, then removes the project's media and lights. A Jellyfin video stays on the server.

## Playlists

The sidebar has **All projects** and your playlists. Selecting a playlist shows only its projects.

- **Create**: click **+** next to "Playlists", type a name, then press Enter. Press Esc to cancel.
- **Rename**: click the pencil icon on a playlist.
- **Delete**: click the trash icon. Its projects stay in your library.
- **Add a project**: use **Add to playlist** on the project and tick one or more playlists. A project can be in several playlists.

A playlist only holds references to projects. If you delete a project, it disappears from every playlist.

## Saving

- Effects save automatically about two seconds after your last change.
- Changes also save when you leave the editor.
- Press `Cmd+S` (or `Ctrl+S`) to save immediately. See [editor.md](editor.md) for the editor shortcuts.

Saving writes only the project's own files. The video or audio file is not rewritten.

## Under the hood

Projects live in the app's data folder. On macOS, this is inside your Application Support folder.

```
<app data folder>/
  settings.json                  app settings
  playlists.json                 playlists and their project IDs
  jellyfin.json                  Jellyfin sign-in for this app
  projects/
    <project-id>/
      project.json               name, media list, clips and lights effects
      media/<media-id>.<ext>     local or YouTube video/audio copy
      cache/waveform-<id>.json   Jellyfin waveform cache
```

- There is no separate effects file. Lights effects are stored in the lights track of `project.json`.
- A Jellyfin project has no file in `media/`. Its `project.json` stores the item ID, the media source ID and the server ID. Playback goes through a local proxy inside the app.
- The first time a Jellyfin project is opened, a small, low-quality audio stream is fetched to draw the waveform. It is cached in `cache/`.
- Project IDs use lowercase letters and digits only, up to 64 characters.
- Project files are written to a temporary file first and then renamed, so an interrupted save does not leave a half-written file.
- The library skips project folders whose `project.json` cannot be read, instead of failing the whole list.
- Deleting a project removes its whole folder.
