<div align="center">

<img src="android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png" width="96" alt="">

# Retro Stamp Studio

**Puts a retro date on your photos, as if a film camera, a VHS camcorder or a Game Boy had printed it.**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![CI](https://github.com/pi0trdotsys/Retro-Stamp-Studio/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Retro-Stamp-Studio/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/pi0trdotsys/Retro-Stamp-Studio)](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest)
![Android 7+](https://img.shields.io/badge/Android-7%2B-3DDC84?logo=android&logoColor=white)
[![License](https://img.shields.io/github/license/pi0trdotsys/Retro-Stamp-Studio)](LICENSE)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/pi0trdotsys/Retro-Stamp-Studio?label=scorecard)](https://scorecard.dev/viewer/?uri=github.com/pi0trdotsys/Retro-Stamp-Studio)

[**Download**](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest) · [Changelog (in Polish)](CHANGELOG.md) · [Report a problem](https://github.com/pi0trdotsys/Retro-Stamp-Studio/issues)

</div>

Pick a photo, choose one of fourteen styles and save the picture with a date that looks as if it came from a 1996 point-and-shoot, a VHS
tape or a boarding pass. The app reads when the photo was taken and fills the date in for you. Everything happens on your device, with no
account, no server and no watermark.

The app itself is called **LUMA dateback**. It is a single screen that works as an Android app and as a web page, from the same code.

## Screenshots

| Choosing a style | Position, size, colour and saving |
|:---:|:---:|
| <img src="docs/screenshots/interface.png" width="300" alt="Top of the screen: a photo of a wet street at dusk with the date '96 12 04 18:52 in orange digits, and below it the list of stamp styles with Orange Quartz selected"> | <img src="docs/screenshots/controls.png" width="300" alt="Rest of the screen: buttons for the position, a size slider, three colours, your own date and time, the photo before and after, the Save to gallery and Share buttons, and the choice of language"> |

<div align="center">

<img src="docs/screenshots/stamp-gallery.png" width="720" alt="The same photo stamped in six styles: Orange Quartz, VHS and Pixel LCD in the top row, Polaroid, Film Edge and Terminal in the bottom row">

The same photo in six of the fourteen styles

</div>

## Features

- **Fourteen styles**: from the orange digits of a film camera to a receipt, a telegram and an arcade hi-score, all listed in
  [Stamp styles](#stamp-styles).
- **The right date at once**: it comes from the photo itself (EXIF) or, if there is none, from the date of the file, and you can type any
  other date and time.
- **Placed the way you like**: six positions, size from ×0.6 to ×3 and three colours: amber, phosphor green and cream.
- **What you see is what you save**: the preview and the saved file use the same layout code.
- **Full resolution, no watermark**: you get a PNG in the size of the original photo.
- **Large photos handled**: files up to 50 MB; a photo over 24 MP or 16,384 px on a side would not fit in the phone's memory, so it is
  made smaller and the app tells you.
- **Straight to the gallery**: on Android "Save to gallery" writes to `Pictures/LUMA dateback` and "Share" opens the system share sheet.
- **Works offline**: the fonts of the stamps come with the app.
- **English and Polish**: the app follows the language of your phone or browser, and you can pick the other one at the bottom of the screen.
- **Updates from inside the app**: it finds a new version by itself and installs it after you agree, see [Update](#update).

## Getting started

### Install

You need Android 7.0 or newer.

1. Open the [latest release](https://github.com/pi0trdotsys/Retro-Stamp-Studio/releases/latest) on your phone and download the APK file.
   If there are several files, take the `.apk` without `debug` in its name.
2. Open the file. If Android asks, allow your browser to install apps.

To use the app in a browser instead, run it [from source](#build-from-source).

### Update

From version 1.3.0 the app updates itself. When you open it, at most every 6 hours, it asks GitHub for new versions, shows everything that
has changed since yours and installs the update after you tap **Update**. It accepts only a file that comes from this
repository, matches the SHA-256 checksum given by GitHub and has the same signature as the installed app.

About once a day the app also checks in the background, even if you never open it, and sends one notification per version, with the list of
changes and a **Update** button. A switch in the same card turns the notifications off.

The **Updates** card at the bottom of the screen shows your version, checks for a new one on demand and opens the history of
changes. Versions up to 1.2.0 cannot update themselves, so install 1.3.0 by hand once.

### Build from source

You need [Bun](https://bun.sh) and Node.js, and for the Android app also JDK 21 and the Android SDK.

```bash
git clone https://github.com/pi0trdotsys/Retro-Stamp-Studio.git
cd Retro-Stamp-Studio
bun install
bun run dev         # the web page at http://localhost:8080
bun run build:apk   # web build, Capacitor sync and a debug APK
```

The APK is written to `android/app/build/outputs/apk/debug/`.

## Stamp styles

| Style | Looks like | Style | Looks like |
|---|---|---|---|
| **Orange Quartz** | 7-segment digits of a film camera | **Pixel LCD** | a Game Boy screen |
| **VHS** | the PLAY display of a video recorder | **Receipt** | a thermal printout |
| **Film Edge** | the print on the edge of Kodak film | **Newsprint** | the caption of a wire photo |
| **Polaroid** | a handwritten note | **Caller ID** | a digital LED display |
| **Terminal** | an EXIF readout | **Boarding Pass** | a ticket stub |
| **Digicam** | a plain year, month and day | **Arcade** | a hi-score screen |
| **Typewriter** | a journal with a 12-hour clock | **Telegram** | words separated by STOP |

Every style, position, size, colour and date format is defined in one file: [`src/lib/stamps.ts`](src/lib/stamps.ts).

## How it works

```
photo            drag and drop or the file picker; the date is read from EXIF DateTimeOriginal
preview, export  the same layout; the export is drawn on a canvas at the photo's own resolution
save (web)       a normal download of the PNG file
save (Android)   "Save to gallery" uses MediaStore (Android 10+), "Share" the system share sheet
```

On Android 7, 8 and 9 "Save to gallery" opens the share sheet too, because those versions have no such way of saving.

## Privacy

Your photos never leave the device. The app has no accounts, no server and no analytics.

The Android app connects to the internet only to look for its own updates: it asks GitHub for the list of published versions, and
downloads a new one only after you agree. GitHub then sees your IP address, as with any visit to a website, but gets nothing about you or
your photos. To install an update, Android asks you to allow installing apps from LUMA dateback.

## Tech stack

- **Web part:** React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Start
- **Stamps:** Canvas 2D, exifr for reading the date, fonts VT323, IBM Plex Mono, Space Mono and Caveat
- **Android app:** Capacitor 8 (Filesystem and Share), Java for saving to the gallery and for updates, Gradle
- **Automation:** GitHub Actions for tests, builds and releases

## Development

```bash
bun run test    # unit tests (Vitest)
bun run lint
bun run build
```

```
src/lib/stamps.ts        styles, date formats, colours and the layout of the stamp
src/lib/render-stamp.ts  photo and stamp drawn on a canvas, saved as PNG
src/lib/exif-date.ts     the date the photo was taken
src/lib/photo.ts         file checks and size limits
src/lib/i18n.ts          all texts in English and Polish; a test checks that none is missing
src/lib/app-update.ts    updates, Android only (native part: android/…/update/)
src/routes/index.tsx     the whole interface
apk/                     separate client-only build for the Android app
android/                 native Android project
docs/IMPLEMENTATION.md   the first design notes, in Polish, partly out of date
```

**Releases.** Raise `versionName` and `versionCode`, add the version to [`CHANGELOG.md`](CHANGELOG.md) and run the
[Release](.github/workflows/release.yml) workflow. It needs the signing key in the repository's Actions secrets, and stops when the version
has no list of changes or the key differs from the previous release. To sign a build on your own computer, create the git-ignored file
`android/keystore.properties` (see [`android/app/build.gradle`](android/app/build.gradle)); without it the release APK stays unsigned.

The project was built with [Lovable](https://lovable.dev/projects/5fe479f0-9170-49b5-aa1c-48c6a0394dfc). Changes pushed to `main` sync with
its editor, so never rewrite the published history.

## Project status

Active. Known limits:

- HEIC photos open only on devices that support this format; elsewhere the app asks you to save the photo as JPEG.
- The descriptions of changes, which the app shows with an update, are only in Polish up to version 1.2.0.

## License

MIT, see [LICENSE](LICENSE). The bundled fonts are under the SIL Open Font License.
