<p align="center">
  <img src="src-tauri/icons/icon.png" width="128" height="128" alt="ArmySync Icon" />
</p>

<h1 align="center">ArmySync</h1>

<p align="center">
  Desktop app to program BTS Army Bomb light shows and play them in sync with your videos.
</p>

---

<p align="center">
  <img src="docs/image.png" alt="ArmySync Editor" width="100%" />
</p>

## See it in action

A concert on the big screen, with two Army Bombs (SE and V4) and LED strips, all synced by ArmySync.

<p align="center">
  <a href="https://www.tiktok.com/@aldrie_/video/7715168366532496660">
    <img src="docs/demo.png" alt="Watch ArmySync running a concert at home on TikTok" width="280" />
  </a>
</p>

## Features

- **[Library](docs/library.md)**: songs from a local file, a YouTube link or your Jellyfin server (streamed, never downloaded), grouped into playlists.
- **[Editor](docs/editor.md)**: drag effects onto a timeline over the video and its waveform. Includes undo/redo, copy/paste and multi-select. Effects: Static Color, Color Fade, Strobe/Flash (BPM with tap sync), Fire and Blackout.
- **[Player](docs/player.md)**: full screen or lights-only view, with live sync offset. With *Follow your TV*, the lights follow a Jellyfin device (Android TV, web) through play, pause, seek and video changes.
- **[Phone Remote](docs/remote.md)**: record effects live by holding color pads, scrub the timeline, start with a sync countdown and calibrate latency.
- **[Bluetooth Lightsticks](docs/lightsticks.md)**: real Army Bombs (V4, V3, SE, Multi) with per-device latency compensation.
- **[Plugins](docs/plugins.md)**: scripts that follow the show live and drive other hardware. The [examples](examples/) run an addressable LED strip through an Arduino and a Bluetooth RGB strip.

<p align="center">
  <img src="docs/player.png" alt="ArmySync Player" width="100%" />
</p>

## How to Use

1. **Add a song**: in the library, click "New Project" and pick a file, a YouTube URL or a Jellyfin video.
2. **Program the lights**: drag effects onto the timeline, or record them live from the phone remote.
3. **Connect your Army Bombs**: open Devices, scan and connect. If a device lags, adjust its delay.
4. **Play**: hit Play in the library to open the Player, or use Cast in the Player to follow a Jellyfin device.

Keyboard shortcuts are listed in the [Editor](docs/editor.md) and [Player](docs/player.md) docs.

## Tech Stack

- [Tauri 2](https://tauri.app) — Desktop runtime (Rust backend)
- [React 19](https://react.dev), [Zustand](https://zustand.docs.pmnd.rs), [Tailwind CSS v4](https://tailwindcss.com), [Vite](https://vitejs.dev), [TypeScript](https://www.typescriptlang.org)
- [btleplug](https://github.com/deviceplug/btleplug) — Cross-platform BLE (Rust)
- [Symphonia](https://github.com/pdeljanov/symphonia) — Audio waveform extraction (Rust)

## Prerequisites

- [Node.js](https://nodejs.org) (v18+) and [pnpm](https://pnpm.io)
- [Rust](https://www.rust-lang.org/tools/install)
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) (only for YouTube songs)

## Getting Started

```bash
pnpm install
pnpm tauri dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm tauri dev` | Start the app in dev mode |
| `pnpm start:plugins` | Run the example plugins ([setup](examples/README.md)) |
| `pnpm build` | Build for production |
| `pnpm test` | Run the tests |
| `pnpm check` | Type-check, lint and Rust format check |
| `pnpm rust:lint` | Clippy |
| `pnpm lint:fix` | ESLint auto-fix |

## Releasing

1. Bump `version` in `src-tauri/tauri.conf.json` and push to `main`.
2. In GitHub, open **Actions → Release → Run workflow**. It builds macOS (Apple Silicon and Intel), Windows and Linux into a draft release `vX.Y.Z`.
3. Review the draft under **Releases** and publish it.

Builds aren't code-signed. The first time, macOS blocks the app. Allow it in **System Settings → Privacy & Security → Open Anyway**, or run `xattr -cr /Applications/ArmySync.app`. On Windows, SmartScreen warns. Choose **More info → Run anyway**.

## Roadmap

- [ ] Release builds via GitHub Releases
- [ ] More effect types
- [ ] Internationalization (i18n)
- [ ] Theming (light/dark mode, custom themes)
- [x] UX improvements (more shortcuts, quality of life tweaks)

## License

[AGPL-3.0](LICENSE)
