<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/icon-white.png">
    <img src="docs/icon-dark.png" alt="" width="96">
  </picture>
</p>
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/wordmark-dark.png">
    <img src="docs/wordmark-light.png" alt="7evenMIX" width="360">
  </picture>
</p>

<p align="center"><b>Plan complete DJ mixes and podcasts, blend tracks beat-accurately and render them as MP3 or WAV.</b><br>
For Windows and Linux, and as 7evenMIX Mobile for Android · runs entirely on your device · no account, no subscription · open source</p>

<p align="center"><a href="https://7evenmix.digital7even.de/"><b>Website</b></a> · <a href="../../releases/latest"><b>Download the latest version</b></a> · <a href="#7evenmix-mobile-for-android"><b>Android app</b></a> · <b>English</b> · <a href="README.de.md">🇩🇪 Deutsche Version</a></p>

![The 7evenMIX mix editor](docs/screens/en/mix.png)

---

## What is it?

7evenMIX turns your tracks into a complete, beat-accurate mix – no controller needed, and no need to record it live in one take. You put your tracks in order, 7evenMIX detects tempo, beatgrid and key, and lines up the transitions automatically, bar by bar. Then you shape each transition the way you would on a mixer: swap the bass, bring in the highs, open the filter, echo out. Finally, 7evenMIX renders the whole mix into a single file.

Made for **DJs and podcasters**: podcasts get series with episodes, a spoken intro and outro, and voice clips that automatically duck the music underneath.

**At a glance**

- Automatic analysis: BPM, beatgrid, downbeat, key, loudness and energy
- Guided workflow in four steps: Tracks → Beatgrid → Order → Mix
- Library with DJ sets (playlists) and podcast series with episodes
- Studio timeline with two decks and curves drawn right on the waveform
- Tempo track: the tempo moves from track to track in smooth tempo ranges
- Keylock, flex grid, echo out, half/double time
- Presets, automix, copy & paste, undo/redo
- Podcast: intro, outro and voice clips with automatic ducking
- Export as MP3 (up to 320 kbps) or WAV, plus a tracklist with timestamps
- Built-in updater with release notes
- Interface in English or German

> 7evenMIX is available in English and German. You choose the language at the first start and can change it any time under **Settings → General**.

---

## Installation

### Windows 10 / 11

1. Download **`7evenMIX-Setup-<version>.exe`** from [Releases](../../releases/latest).
2. Double-click it and follow the wizard. 7evenMIX then appears in the Start menu and on the desktop.

Prefer no installation? Download **`7evenMIX-<version>-portable.exe`** – e.g. onto a USB stick – and run it directly.

> **Windows SmartScreen:** On first launch, Windows may say "Windows protected your PC" because the app is not digitally signed. Click **More info → Run anyway**.

### Linux (e.g. Ubuntu)

- **AppImage:** download `7evenMIX-<version>-x86_64.AppImage`, make it executable and run it:
  ```bash
  chmod +x 7evenMIX-*.AppImage
  ./7evenMIX-*.AppImage
  ```
- **Debian/Ubuntu package:** download `7evenMIX-<version>-amd64.deb` and install it:
  ```bash
  sudo apt install ./7evenMIX-*-amd64.deb
  ```

**Requirements:** a 64-bit system. For long sets (over an hour), 8 GB of RAM is recommended.

### Updates

7evenMIX checks for a new version at startup. A card then appears at the bottom right of the start page with **Download update now** and the release notes. Your library, playlists, mixes and presets are kept with every update.

---

## Start page

![Start page](docs/screens/en/start.png)

The start page sums up what 7evenMIX does. Enter a name and click **Create mix** – or jump straight to any of the four steps in the top bar. The **gear icon** at the top right opens the settings.

---

## Step 1 – Tracks & playlists

![Tracks and playlists](docs/screens/en/library.png)

This is where you collect your tracks. On the left, the library is split into three sections:

| Section | Contents |
| --- | --- |
| **Tracks & Playlists** | *Alle Tracks* – every track in the library |
| **DJ Sets** | Your playlists. Each playlist becomes its own mix. |
| **Podcasts** | Podcast series and their episodes (see [Podcasts](#podcasts)) |

**Adding tracks**
- Drag audio files into the dashed area or click **Add tracks**. MP3, WAV, FLAC, AIFF, M4A and OGG are supported.
- New tracks go into the currently selected playlist or episode, and analysis starts right away in the background.
- Your files stay where they are – 7evenMIX only remembers their location.

**One track, several playlists**
- A track can be in several playlists and episodes at once. Just drag it onto another playlist, or use **+ Add to …** in the track details.
- **Remove** inside a playlist only takes the track out of that playlist. It is deleted completely only once it is no longer in any playlist or episode – or when you delete it under *Alle Tracks*. All cached analysis data is removed as well.

**What the columns mean**

| Column | Meaning |
| --- | --- |
| **BPM** | Tempo. Values within 0.20 BPM of a whole number are rounded automatically (e.g. 157.80 → 158.00). |
| **Key** | Key in Camelot notation (e.g. 8A = A minor) |
| **Energie** | Rough energy rating from 1 (calm) to 10 (very energetic) |
| **LUFS / Peak** | Measured loudness (ITU-R BS.1770) and highest peak |
| **Gain** | How much 7evenMIX adjusts the track so all tracks play equally loud |

At the top right you set the **BPM range** (default 140–220; for slower music e.g. 70–140) and the **target loudness**.

### Track details

![Track details with grid view](docs/screens/en/inspector.png)

Clicking a track opens its details:

- **Top waveform:** the whole track in high resolution. Click or drag to choose the section shown below.
- **Preview point:** clicking the waveform sets a turquoise point where **Preview** starts. During playback the waveform scrolls smoothly under the playhead.
- **Grid view:** every line should sit at the start of a kick; the red numbered lines mark the start of each bar. Use the mouse wheel to zoom in and Shift + mouse wheel to scroll.
- If a track starts with silence, bar 1 is placed on the first kick automatically.
- Here you see the info and waveform; the beatgrid is edited in the **Beatgrid** step. Gain, rating, playlists and comment can be changed right here.

---

## Step 2 – Check the beatgrid

![Check the beatgrid](docs/screens/en/beatgrid.png)

For clean transitions, the lines need to sit exactly on the kicks. Go through the tracks on the left one by one and confirm each with **Grid is correct – next track**. In most cases the analysis is already spot on.

| Problem | Fix |
| --- | --- |
| Tempo detected at half or double speed | **÷2** or **×2** |
| Tempo slightly off | **−0.01 / +0.01**, type a value or **round** |
| Lines sit slightly before or after the kicks | Shift the **beatgrid** in 1 or 10 ms steps – or drag a line with the mouse |
| Bar "1" is not on the downbeat | Move the **Bar marker** by one beat |
| Track too loud or too quiet | **Gain correction** in dB |
| Back to the analysis result | **Grid from analysis** |

### Flex grid: tempo changes and offsets after a break

![Flex grid with two areas](docs/screens/en/flexgrid.png)

If the tempo changes within a track, or the kick comes back offset after a break, 7evenMIX usually detects it and shows **Flex grid detected** with every spot to jump to. To do it by hand:

1. Click the spot in the zoom view where bridging should start (no main part playing there, e.g. the start of the break), then **Flex In**.
2. Click exactly on the first kick of the new section, then **Flex Out**. The new bar marker goes there and the tempo from this point on is measured.
3. In between, the grid runs as a smooth curve from the old to the new tempo. Several areas per track are possible.

The **Flex-Grid** box lists every area with its tempo. Click the **BPM ✎** to enter a different tempo – the transition curve follows it. **✕** removes an area, **Fixed grid** removes all.

---

## Step 3 – Set the order

![Order](docs/screens/en/order.png)

Drag rows to reorder them, or let 7evenMIX sort them:

- **Nach Tempo (steigend)** – by tempo, ascending: ideal for a set that builds up
- **Nach Tonart (harmonisch)** – by key, so compatible keys follow each other
- **Automatisch anordnen** – automatic, considering tempo and key together

The summary above shows how often the tempo drops and where keys clash. Transitions you have already shaped are kept when you reorder or add tracks later.

---

## Step 4 – Build the mix

![Mix editor](docs/screens/en/mix.png)

The heart of 7evenMIX. At the top you choose the mix, the **tempo** (*follows the tracks* or *fixed*), **Keylock**, and undo/redo.

**The timeline**
- **Overview (top):** the entire mix with the titles of all tracks. The white frame shows the visible section.
- **Zooming:** the mouse wheel zooms in exactly where the mouse points; Shift + mouse wheel scrolls.
- **Deck 1 and Deck 2:** tracks alternate between the decks, just like on a DJ mixer. The knobs on the left show volume, highs, mids, lows, bass and filter at the current position.
- **Purple tab:** a transition. Drag it to move it; drag its right edge to change its length – everything snaps to bars.
- **White lines:** the transition curves, editable right on the waveform.
- **Tempo track (bottom, orange):** the mix tempo over time.

By default, a transition starts at the end of the last climax of track A, lasts 16 bars and leads into the intro of track B.

### Shaping a transition

![Transition settings](docs/screens/en/transition.png)

- **Preset, length, start in track A, entry of track B** – the key settings at a glance. **Preview transition** previews just this transition.
- **Copy / Paste** (top right of the transition): put a finished transition onto another one – tick **mit Länge & Position** to carry over length and mix points as well.
- **Tempo change**: the tempo range happens *before*, *during* or *after* the transition.
- **Echo-Out:** track A fades out with a tempo-synced echo.
- **Curves per track**: for volume, bass, lows, mids, highs and filter, choose *Keine* (none), *Crossfade*, *Einblenden* (fade in), *Ausblenden* (fade out), *Swap*, *Swap-Fade* or *Manuell* (manual).
- **Fine-tuning**: start and entry beat by beat, phase and grid of track B in milliseconds, **To all transitions** and your own presets.

**Curves on the waveform:** drag a point to move it (snaps to beats, hold Shift for free placement), click to add a point, drag the diamond in the middle to bend the curve, double-click a point to delete it.

**Built-in presets:** Bass swap, Crossfade, Highs first, Bass first, Filter fade, Echo out and Quick cut. **Automix** applies a preset to all transitions at once.

### Playlist

![Playlist](docs/screens/en/playlist.png)

The **Playlist** tab lists all tracks in the mix with transition, length, key match, BPM and tempo change. With the **½× / 1× / 2× factor** you can mix tracks at half or double tempo (half/double time).

### Render the mix

In the bar at the top right, choose the format (MP3 320/256/192 kbps or 16-bit WAV) and master level, then click **Render**. 7evenMIX renders faster than real time and saves the file directly.

**Render a range:** drag a range in the time ruler at the top and only that part is rendered – handy for quickly testing transitions. ✕ or Esc clears it.

![Render range in the mix](docs/screens/en/render-range.png)

 **Tracklist (.txt)** creates a track list with timestamps – ready for SoundCloud, Mixcloud or YouTube.

---

## Podcasts

![Podcast series with episodes](docs/screens/en/podcast-library.png)

Under **Podcasts** you create a series, for example "Bass Talk". The first episode is created automatically; add more with **+ Add new episode**. Each episode is its own mix with its own tracks.

<p align="center"><img src="docs/screens/en/new-episode.png" alt="Creating a new episode" width="560"></p>

When you create a new episode, **the intro and outro of the previous episode are carried over**. 7evenMIX also asks whether to carry over the other settings – transition template, tempo mode, keylock and the music level under speech.

![Podcast tab in the mix](docs/screens/en/podcast.png)

An episode's mix has a **Podcast** tab:

- **Intro:** while you speak, the music rises quietly and muffled "from the depths", then builds up fully once the speech ends. *Musik setzt ein* (music starts) and *Aufbau danach* (build-up afterwards) control the timing.
- **Outro:** the last track fades gently under the outro. By default it starts at the end of the last climax and can be moved in 4-bar steps.
- **Voice track:** voice clips anywhere in the mix – the music is lowered automatically underneath (ducking). Set how much on the right.

Speech appears as purple blocks in the timeline. The podcast features can also be enabled for DJ sets in the settings.

---

## 7evenMIX Mobile for Android

![7evenMIX Mobile: tracks, beatgrid, order and mix](docs/screens/mobile/en/hero.png)

<img src="docs/screens/mobile/qr-apk.png" alt="QR code for downloading 7evenMIX Mobile" width="150" align="right">

The same four steps on your phone: add tracks, check beatgrids, sort and mix, then render right on the device. Offline and without an account.

- **Analysis on the phone:** tempo, beatgrid and key, tuned for hard, fast music
- **Mix editor in landscape** with curves, tempo changes, effects and vocal drops
- **Render as MP3 or WAV**, with a tracklist and timestamps
- **Snippet, story and reel:** a short teaser of every transition, as audio or as a 9:16 video with cover and tracklist
- **SmartSync** with 7evenMIX on your PC (see below)

**Download:** scan the QR code with your phone or get the APK from the [7evenMIX Mobile releases](https://github.com/digital7even/7even-mix-mobile/releases/latest). Android 6 or newer. More in the [7evenMIX Mobile repository](https://github.com/digital7even/7even-mix-mobile).

<br clear="right">

## SmartSync with your phone

With **SmartSync** you sync chosen playlists and their mix directly with 7evenMIX Mobile on your Android phone, without any cloud, whenever PC and phone are on the same Wi-Fi.

- **Pairing:** Settings → SmartSync → *Pair phone*. On the phone, tap *SmartSync* on the start page and scan the QR code or enter the 6-digit code. The connection is encrypted, and after pairing no code is needed.
- **Choice:** you decide which playlists are synced. The choice applies to both devices. New tracks in these playlists come along on both sides, including the audio files (only the mix tracks, all tracks or no audio). Tracks from the phone are saved on the PC in *Music/7evenMIX SmartSync* (changeable).
- **Automatic or manual:** syncing happens whenever both devices are on Wi-Fi and 7evenMIX is open, never during playback or export. If the same mix was changed on both sides, the phone asks which version to keep.
- **Podcasts** stay on the PC and are not synced.
- On first pairing, Windows may ask whether 7evenMIX may use the network; please allow it.

## Settings

<p align="center"><img src="docs/screens/en/settings.png" alt="Settings" width="560"></p>

Open them with the **gear icon** at the top right; a side menu groups them:

- **General:** language, analysis, save location for mixes (ask every time or a fixed folder – existing files are never overwritten), podcast features for DJ sets and **Unlock features** with a key
- **Sound & Playback:** output device, latency/buffer and an offset in milliseconds (e.g. for Bluetooth headphones)
- **Custom presets:** all your transition presets, export and import them one by one or all together
- **Cloud Backup:** sync via a cloud folder such as Dropbox, OneDrive, Google Drive or Nextcloud
- **System & Diagnostics:** diagnostic test, error report, reset the app, version number

### Diagnostic test

<p align="center"><img src="docs/screens/en/diagnose.png" alt="Diagnostic test" width="560"></p>

Checks the computer, storage, library, audio output and playback performance under load in about 15 seconds and gives recommendations. The report can be exported as a text file.

### Error report

<p align="center"><img src="docs/screens/en/error-report.png" alt="Exporting an error report" width="560"></p>

If something goes wrong, briefly describe what happened and click **Export error report**. 7evenMIX saves a text file with the app version, operating system, CPU, RAM, graphics card, audio devices and drivers, the current mix and your most recent steps. No audio files are included, and your user folder is anonymised. With **Log last track only** you get a short report on just the most recently corrected track instead – with the analysis values and your corrections. Ideally attach the audio file too. You can attach the report to an [issue](../../issues).

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Play / stop (in the mix and in track details) |
| Ctrl + Z | Undo |
| Ctrl + Y or Ctrl + Shift + Z | Redo |
| Mouse wheel | Zoom the timeline at the mouse position |
| Shift + mouse wheel | Scroll the timeline |
| Shift while dragging | Place a curve point freely (no snapping) |
| Double-click a point / grid marker | Remove the point or marker |

---

## FAQ

**Are my tracks uploaded anywhere?**
No. Analysis, playback and rendering run entirely on your computer. 7evenMIX only contacts GitHub to check for new versions.

**Where does 7evenMIX store the library and mixes?**
On Windows in `%APPDATA%\7evenMIX`, on Linux in `~/.config/7evenMIX`. Your audio files stay where they are.

**A track no longer plays.**
The file was probably moved or renamed. Simply add it again.

**The tempo was detected at double or half speed.**
Check the BPM range in the library or fix the track with **÷2** or **×2**.

**Does 7evenMIX work with slower genres?**
Yes. Set a suitable BPM range (e.g. 70–140 for house or hip-hop) and re-analyse the tracks.

**Is there a Mac version?**
Not at the moment – 7evenMIX is available for Windows and Linux.

---

## For developers: build it yourself

Requirement: [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm start            # start the app in development mode
npm test             # analysis tests
npm run dist         # Windows: installer and portable EXE in dist/
npm run dist:linux   # Linux: AppImage and .deb in dist/
```

Every push to `main` that changes program code automatically builds a new version for Windows and Linux via GitHub Actions and publishes it under Releases.

| Path | Contents |
| --- | --- |
| `src/main.js` | Main process: window, file access, saving, updater |
| `src/preload.js` | Narrow, secured bridge between the UI and the system |
| `src/ui/index.src.html` | UI, mix engine, playback and export |
| `src/core/analysis.js` | Analysis and time-stretching (separate worker thread) |
| `scripts/build-ui.js` | Assembles the UI into `src/app/` |
| `test/` | Automated analysis tests |
| `build/` | App icon, installer graphics and license text |
| `docs/` | Images for this page |

Tech: Electron, Web Audio API (offline rendering), Web Workers, IndexedDB, electron-updater.

---

## License

7evenMIX is open source under the [MIT License](LICENSE).
© 2026 Digital7even

Third-party components:
- [Electron](https://www.electronjs.org) – MIT License
- [electron-updater](https://github.com/electron-userland/electron-builder) – MIT License
- [Poppins](https://github.com/itfoundry/Poppins) – SIL Open Font License 1.1 (`assets/fonts/OFL.txt`)
- [lamejs](https://github.com/zhuker/lamejs) (MP3 encoder) – LGPL 3.0, included as a separate file
- [Signalsmith Stretch](https://github.com/Signalsmith-Audio/signalsmith-stretch) (keylock) – MIT license
