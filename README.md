# Shiori — a reading companion that locks your phone until you read

Personal Android app (React Native + Expo). Shiori means *bookmark*: the mascot
changes mood with what you are doing (calm while reading, fired up in a strict
lock, mysterious in Discover, sad-but-not-beaten when you miss a day).

## Install the ready-made APK (no build needed)

1. Copy `shiori-0.1.0.apk` to your phone (USB, Google Drive, Telegram to yourself…).
2. Open it. Android asks to allow installs from that app: allow it, then **Install**.
3. Open Shiori. The first time you start a focus session, Android asks to **pin** the app. Tap *Got it*.

The APK is arm64 only (any phone from the last ~8 years) and is signed with a debug key, which is fine for personal use.

## What it does

| Screen | What you can do |
| --- | --- |
| Home | Daily goal (minutes), streak, this week, continue reading, your shelf, add a PDF from the phone |
| Discover | Type a topic → open-access papers and journal articles from **arXiv** and **OpenAlex**. *Save PDF* downloads it to your shelf; if there is no PDF it is saved as a web article |
| Focus | Pick 15/30/45/60 min, the paper, read or listen, and **Strict** or **Gentle** lock |
| Locked session | Countdown, the paper (or the narrator), switch read ⇄ listen. Back button is blocked |
| Listen | Text-to-speech of the whole PDF, part by part, with speed 0.8×–1.5×. Remembers where you stopped |
| Settings | Goal length, whether listening counts toward the goal |

PDFs render offline with a bundled pdf.js; the text is extracted in the background so it can be read aloud.

## How the lock works (and its limits)

* **Default: Android screen pinning.** During a session Shiori pins itself. Home/Recents do nothing.
  Android always lets the owner unpin with a long press of *Back + Overview*.
  In **Strict** mode Shiori pins itself again as soon as it is back in front, and the session keeps
  running even if you restart the app. Tip: *Settings → Security → App pinning → Ask for PIN before unpinning*.
* **Gentle**: hold *Exit* for 10 seconds to leave. That session does not count.
* **Kiosk mode (truly no way out, optional, advanced):** make Shiori the *device owner*. Android only
  allows this on a phone with **no accounts added** (usually right after a factory reset), so most people
  should stay with pinning. If you want it: `adb shell dpm set-device-owner com.yveane.shiori/expo.modules.focuslock.ShioriAdminReceiver`.
  Removing a device owner usually needs a factory reset, so read about it before you do this.
* Phone calls keep working in every mode.

## Build it yourself

Needs Node 20+, JDK 17, Android SDK (Android Studio).

```bash
npm install
npm test                 # unit tests (search parsers, text chunking, moods, streak)
npx tsc --noEmit         # type check
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

Or run on a plugged-in phone: `npx expo run:android`. For a quick UI look in a browser: `npx expo start --web`
(PDF pages and the lock only work on the phone).

If you change `src/lib/pdfEngine.web.js`, rebuild the bundled reader with `node scripts/build-pdf-html.mjs`.

## Project layout

```
src/App.tsx                 tabs, routing, background text extraction
src/theme.ts                Shiori design system: paper, ink, 7 moods
src/components/             Mascot (7 faces), panels, PdfView (pdf.js in a WebView)
src/screens/                Home, Discover, FocusSetup, LockedSession, Reader, Listen, Settings
src/lib/search.ts           arXiv + OpenAlex search
src/lib/tts.ts, text.ts     read-aloud narrator, text cleanup and chunking
src/lib/focusLock.ts        JS side of the lock
modules/focus-lock/         native Kotlin module: startLockTask / stopLockTask / device owner
assets/fonts/               Shippori Mincho B1 + Zen Kaku Gothic New (subset, OFL)
```
