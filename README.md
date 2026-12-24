<div align="center">

# 🎞️ Retro Stamp Studio

**Burn retro film, VHS and digicam timestamps onto photos - web app and Android APK · Retro znaczniki daty (film, VHS, aparat) na zdjęciach - aplikacja web i APK**

*Web app · Native Android · Zero backend.* The app itself is called **LUMA dateback**.

[![License](https://img.shields.io/github/license/pi0trdotsys/Retro-Stamp-Studio?style=flat-square&color=000000&labelColor=000000)](LICENSE)
[![CI](https://github.com/pi0trdotsys/Retro-Stamp-Studio/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Retro-Stamp-Studio/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/pi0trdotsys/Retro-Stamp-Studio?style=flat-square&label=release&color=000000&labelColor=000000)](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest)
[![React](https://img.shields.io/badge/React-19-000000?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-000000?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-000000?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-000000?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-000000?style=flat-square&logo=capacitor&logoColor=white)](https://capacitorjs.com)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/pi0trdotsys/Retro-Stamp-Studio?style=flat-square)](https://scorecard.dev/viewer/?uri=github.com/pi0trdotsys/Retro-Stamp-Studio)

</div>

<br>

<div align="center">
<sub>Upload a photo → pick a style → the shot's own EXIF date is proposed automatically → export a full‑resolution PNG.</sub>
</div>

<br>

---

## 🖼️ Screenshots

<div align="center">

<img src="docs/screenshots/stamp-gallery.png" width="820" alt="The same photo stamped with six of LUMA dateback's retro styles: Orange Quartz, VHS, Polaroid, Pixel LCD, Newsprint, Caller ID">

<sub>Same frame, six of the fourteen styles.</sub>

<br><br>

<img src="docs/screenshots/interface.png" width="340" alt="App controls: position, size, color swatches, and custom date/time pickers">

<sub>Position · size · color · custom date & time.</sub>

</div>

<br>

---

## ✨ Features

- Fourteen retro stamp styles (see below), all rendered client-side on a `<canvas>` at the photo's native resolution
- The photo's own EXIF capture date is proposed automatically; custom date/time, position, size and color are adjustable
- The preview uses the same layout code as the export, so what you see is what you save
- Full-resolution PNG export with no watermark; photos too large for the phone's memory (over 24 MP or 16,384 px on a side) are scaled down and the app says so
- On Android, "Save to gallery" writes straight to `Pictures/LUMA dateback` and "Share" opens the system share sheet
- Works offline: the stamp fonts are bundled with the app
- Android updates from inside the app: it finds a new release by itself, lists every change since your version and installs it with one tap
- Runs as a website and as a native Android app from one codebase
- No accounts, no backend, no analytics

## 🧰 Tech stack

React 19, TypeScript, Vite, Tailwind 4 and TanStack Start for the web app; Capacitor 8 (Filesystem, Share) for the Android shell, built with Gradle; GitHub Actions for CI.

## 📷 What it is

A single, data‑less screen. Fourteen ways to make a photo look like it came from something else - a 1996 point‑and‑shoot, a VHS camcorder, a Game Boy Camera, a wire‑service print, a boarding pass. Everything renders client‑side on a `<canvas>`, at the photo's native resolution, with no watermark and no server in the loop.

The same screen ships two ways: as a website, and as a signed native Android app - one design system, one codebase, no logic duplicated.

<br>

## 🏷️ Stamp styles

| | | |
|---|---|---|
| **Orange Quartz** - 7‑segment LCD | **VHS** - PLAY OSD | **Film Edge** - Kodak print |
| **Polaroid** - handwritten | **Terminal** - EXIF readout | **Digicam** - Y.M.D clean |
| **Typewriter** - 12h journal | **Pixel LCD** - Game Boy | **Receipt** - thermal print |
| **Newsprint** - wire photo | **Caller ID** - digital LED | **Boarding Pass** - ticket stub |
| **Arcade** - hi‑score screen | **Telegram** - STOP‑separated | |

Every style, position, scale, color, and custom date/time is defined in one file - [`src/lib/stamps.ts`](src/lib/stamps.ts).

<br>

## ⚙️ Under the hood

```
input           →  drag/drop or file capture, EXIF DateTimeOriginal read on upload
render          →  canvas at native resolution, shared by live preview and export
export (web)    →  Blob URL → <a download>
export (native) →  "Save to gallery": MediaStore (Android 10+) · "Share": native Share Sheet
```

No accounts. No backend. No analytics. The entire product is `src/lib/stamps.ts`, `src/lib/render-stamp.ts`, `src/lib/exif-date.ts`, and one route.

<br>

## 🚀 Getting started

```bash
npm install
npm run dev
```

Build the Android APK (Capacitor):

```bash
npm run build:apk        # web build → cap sync → gradlew assembleDebug
```

A signed release build needs a local, git‑ignored `android/keystore.properties` - see [`android/app/build.gradle`](android/app/build.gradle).

To publish a version, raise `versionName` and `versionCode`, add its section to [`CHANGELOG.md`](CHANGELOG.md) and run the [Release](.github/workflows/release.yml) workflow. It needs the signing key in the repository's Actions secrets and refuses a version without a list of changes or with a different key.

<br>

## 🗂️ Structure

```
src/lib/stamps.ts        specification — presets, formatting, colors
src/lib/render-stamp.ts  canvas → PNG blob renderer
src/lib/exif-date.ts     EXIF capture-date detection
src/routes/index.tsx     the entire UI
src/lib/photo.ts         file checks and export size limits
src/lib/app-update.ts    in-app updates, Android only (native part: android/…/update/)
apk/                     standalone client build, no SSR — feeds the Capacitor shell
android/                 native Android project
docs/IMPLEMENTATION.md   architecture notes for contributors
```

<br>

## 📲 Get the app

A signed APK is attached to every [release](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest).

From version 1.3.0 the Android app updates itself: it checks GitHub for a new release when you open it (at most every 6 hours), shows everything that changed since your version and installs it after you tap "Zaktualizuj". The file has to come from this repository, match GitHub's SHA-256 and carry the same signature as the installed app. Versions up to 1.2.0 have no updater, so 1.3.0 has to be installed by hand once.

All changes are listed in [`CHANGELOG.md`](CHANGELOG.md) (in Polish).

<br>

## 📌 Project status

Active

## 📄 License

MIT - see [LICENSE](LICENSE).

<br>

---

<div align="center">
<sub>Built with <a href="https://lovable.dev/projects/5fe479f0-9170-49b5-aa1c-48c6a0394dfc">Lovable</a> · engineered with <a href="https://claude.com/claude-code">Claude Code</a></sub>
</div>
