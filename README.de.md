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

<p align="center"><b>Komplette DJ-Mixe und Podcasts planen, beatgenau überblenden und als MP3 oder WAV rendern.</b><br>
Für Windows und Linux, und als 7evenMIX Mobile für Android · läuft komplett auf deinem Gerät · keine Anmeldung, kein Abo · Open Source</p>

<p align="center"><a href="https://7evenmix.digital7even.de/de/"><b>Webseite</b></a> · <a href="../../releases/latest"><b>Neueste Version herunterladen</b></a> · <a href="#7evenmix-mobile-für-android"><b>Android-App</b></a> · <b>Deutsch</b> · <a href="README.md">🇬🇧 English version</a></p>

![Der Mix-Editor von 7evenMIX](docs/screens/mix.png)

---

## Worum geht es?

7evenMIX baut aus deinen Tracks einen kompletten, beatgenauen Mix – ohne Controller und ohne dass du ihn live in einem Rutsch aufnehmen musst. Du legst die Tracks in eine Reihenfolge, 7evenMIX erkennt Tempo, Beatgrid und Tonart und legt die Übergänge automatisch taktgenau übereinander. Danach formst du jeden Übergang so, wie du ihn am Pult fahren würdest: Bass tauschen, Höhen einblenden, Filter aufziehen, Echo-Out. Am Ende rendert 7evenMIX den ganzen Mix als eine Datei.

Gemacht für **DJs und Podcaster**: Für Podcasts gibt es Serien mit Folgen, ein gesprochenes Intro und Outro sowie Sprachclips, unter denen die Musik automatisch leiser wird.

**Auf einen Blick**

- Automatische Analyse: BPM, Beatgrid, Taktmarker, Tonart, Lautheit und Energie
- Geführter Ablauf in vier Schritten: Tracks → Beatgrid → Reihenfolge → Mix
- Bibliothek mit DJ-Sets (Playlists) und Podcast-Serien mit Folgen
- Studio-Zeitleiste mit zwei Decks und Kurven direkt auf der Wellenform
- Tempo-Spur: Das Tempo wandert in sauberen Tempo-Ranges von Track zu Track
- Keylock, Flex-Grid, Echo-Out, Half-/Double-Time
- Presets, Automix, Kopieren & Einfügen, Rückgängig/Wiederholen
- Podcast: Intro, Outro und Sprachclips mit automatischem Ducking
- Export als MP3 (bis 320 kbit/s) oder WAV, dazu eine Tracklist mit Zeitmarken
- Eingebauter Updater mit Versionshinweisen
- Oberfläche auf Deutsch oder Englisch

> 7evenMIX gibt es auf Deutsch und Englisch. Die Sprache wählst du beim ersten Start, ändern kannst du sie jederzeit unter **Einstellungen → Allgemeines**.

---

## Installation

### Windows 10 / 11

1. Unter [Releases](../../releases/latest) die Datei **`7evenMIX-Setup-<Version>.exe`** herunterladen.
2. Doppelklick und dem Assistenten folgen. 7evenMIX erscheint danach im Startmenü und auf dem Desktop.

Lieber ohne Installation? **`7evenMIX-<Version>-portable.exe`** herunterladen – etwa auf einen USB-Stick – und direkt starten.

> **Windows SmartScreen:** Beim ersten Start kann „Der Computer wurde durch Windows geschützt“ erscheinen, weil die Anwendung nicht digital signiert ist. Klicke auf **Weitere Informationen → Trotzdem ausführen**.

### Linux (z. B. Ubuntu)

- **AppImage:** `7evenMIX-<Version>-x86_64.AppImage` herunterladen, ausführbar machen und starten:
  ```bash
  chmod +x 7evenMIX-*.AppImage
  ./7evenMIX-*.AppImage
  ```
- **Debian/Ubuntu-Paket:** `7evenMIX-<Version>-amd64.deb` herunterladen und installieren:
  ```bash
  sudo apt install ./7evenMIX-*-amd64.deb
  ```

**Systemvoraussetzungen:** 64-Bit-System. Für lange Sets (über eine Stunde) sind 8 GB Arbeitsspeicher empfehlenswert.

### Updates

7evenMIX prüft beim Start, ob es eine neue Version gibt. Unten rechts auf der Startseite erscheint dann eine Karte mit **Jetzt Update laden** und den Versionshinweisen. Deine Bibliothek, Playlists, Mixe und Presets bleiben bei jedem Update erhalten.

---

## Die Startseite

![Startseite](docs/screens/start.png)

Die Startseite zeigt in Kurzform, was 7evenMIX kann. Gib einen Namen ein und klicke **Neuen Mix starten** – oder springe über die vier Schritte oben in der Leiste direkt zu einem Bereich. Rechts oben öffnet das **Zahnrad** die Einstellungen.

---

## Schritt 1 – Tracks & Playlists

![Tracks und Playlists](docs/screens/library.png)

Hier sammelst du alle Tracks. Links ist die Bibliothek in drei Bereiche gegliedert:

| Bereich | Inhalt |
| --- | --- |
| **Tracks & Playlists** | *Alle Tracks* der Bibliothek |
| **DJ Sets** | Deine Playlists. Jede Playlist wird zu einem eigenen Mix. |
| **Podcasts** | Podcast-Serien mit ihren Folgen (siehe [Podcasts](#podcasts)) |

**Tracks hinzufügen**
- Audiodateien in das gestrichelte Feld ziehen oder auf **Tracks hinzufügen** klicken. Unterstützt werden MP3, WAV, FLAC, AIFF, M4A und OGG.
- Neue Tracks landen in der gerade gewählten Playlist bzw. Folge. Die Analyse startet sofort im Hintergrund.
- Die Dateien bleiben, wo sie sind – 7evenMIX merkt sich nur den Speicherort.

**Ein Track, mehrere Playlists**
- Ein Track kann gleichzeitig in mehreren Playlists und Folgen liegen. Zieh ihn einfach auf eine weitere Playlist oder nutze in den Track-Details **+ Hinzufügen zu …**.
- **Entfernen** in einer Playlist nimmt den Track nur dort heraus. Komplett gelöscht wird er erst, wenn er in keiner Playlist und Folge mehr liegt – oder wenn du ihn unter *Alle Tracks* löschst. Dabei werden auch alle zwischengespeicherten Analysedaten entfernt.

**Was die Spalten bedeuten**

| Spalte | Bedeutung |
| --- | --- |
| **BPM** | Tempo. Werte, die höchstens 0,20 BPM neben einer ganzen Zahl liegen, werden automatisch gerundet (z. B. 157,80 → 158,00). |
| **Key** | Tonart in Camelot-Schreibweise (z. B. 8A = A-Moll) |
| **Energie** | Grobe Einschätzung von 1 (ruhig) bis 10 (sehr energiegeladen) |
| **LUFS / Peak** | Gemessene Lautheit (ITU-R BS.1770) und lautester Spitzenwert |
| **Gain** | Wie stark 7evenMIX den Track anpasst, damit alle Tracks gleich laut klingen |

Oben rechts stellst du den **BPM-Bereich** (Standard 140–220, für langsamere Musik z. B. 70–140) und die **Ziel-Lautheit** ein.

### Track-Details

![Track-Details mit Grid-Ansicht](docs/screens/inspector.png)

Ein Klick auf einen Track öffnet seine Details:

- **Obere Wellenform:** der ganze Track in hoher Auflösung. Klicken oder ziehen wählt den Ausschnitt darunter.
- **Vorhör-Punkt:** Ein Klick in die Welle setzt einen türkisen Punkt, ab dem **Vorhören** startet. Beim Abspielen läuft die Welle flüssig unter der Abspiellinie durch.
- **Grid-Ansicht:** Jede Linie sollte am Anfang eines Kicks liegen, die roten nummerierten Linien sind Taktanfänge. Mit dem Mausrad zoomst du hinein, mit Umschalt + Mausrad blätterst du.
- Beginnt ein Track mit Stille, liegt der erste Taktanfang automatisch auf dem ersten Kick.
- Hier siehst du Infos und Wellenform; bearbeitet wird das Beatgrid im Schritt **Beatgrid**. Gain, Bewertung, Playlists und Kommentar lassen sich direkt ändern.

---

## Schritt 2 – Beatgrid prüfen

![Beatgrid prüfen](docs/screens/beatgrid.png)

Für saubere Übergänge müssen die Linien genau auf den Kicks liegen. Geh die Tracks links der Reihe nach durch und bestätige jeden mit **Grid stimmt – nächster Track**. In den allermeisten Fällen passt die Analyse schon.

| Problem | Lösung |
| --- | --- |
| Tempo halb oder doppelt so schnell erkannt | **÷2** bzw. **×2** |
| Tempo minimal daneben | **−0,01 / +0,01**, Wert eintippen oder **runden** |
| Linien liegen kurz vor oder nach den Kicks | **Beatgrid** in 1- oder 10-ms-Schritten verschieben – oder eine Linie mit der Maus ziehen |
| Die „1“ liegt nicht am Taktanfang | **Taktmarker** um einen Beat verschieben |
| Track zu laut oder zu leise | **Gain-Korrektur** in dB |
| Alles wie nach der Analyse | **Grid aus Analyse** |

### Flex-Grid: Tempowechsel und Versatz nach dem Break

![Flex-Grid mit zwei Bereichen](docs/screens/flexgrid.png)

Ändert sich das Tempo innerhalb eines Tracks oder setzt die Kick nach einem Break versetzt ein, erkennt 7evenMIX das meist selbst und zeigt **Flex-Grid erkannt** mit jeder Stelle zum Anspringen. Von Hand geht es so:

1. Im Zoom auf die Stelle klicken, ab der überbrückt werden soll (dort läuft kein Mainpart, z. B. Beginn des Breaks), dann **Flex In**.
2. Genau auf die erste Kick des neuen Abschnitts klicken, dann **Flex Out**. Dort liegt der neue Taktmarker, das Tempo ab hier wird gemessen.
3. Dazwischen läuft das Raster als weiche Kurve vom alten ins neue Tempo. Pro Track sind mehrere Bereiche möglich.

Im Kasten **Flex-Grid** siehst du jeden Bereich mit seinem Tempo. Ein Klick auf die **BPM ✎** trägt ein anderes Tempo ein – die Übergangskurve richtet sich danach. **✕** entfernt einen Bereich, **Festes Grid** alle.

---

## Schritt 3 – Reihenfolge festlegen

![Reihenfolge](docs/screens/order.png)

Zeilen per Drag & Drop verschieben oder automatisch anordnen lassen:

- **Nach Tempo (steigend)** – ideal für ein Set, das sich steigert
- **Nach Tonart (harmonisch)** – möglichst passende Tonarten nacheinander
- **Automatisch anordnen** – berücksichtigt Tempo und Tonart zusammen

Die Zusammenfassung darüber zeigt, wie oft das Tempo fällt und wo Tonarten kollidieren. Bereits gestaltete Übergänge bleiben beim Umsortieren und beim späteren Einfügen neuer Tracks erhalten.

---

## Schritt 4 – Mix bauen

![Mix-Editor](docs/screens/mix.png)

Das Herzstück von 7evenMIX. Ganz oben wählst du den Mix, das **Tempo** (*folgt den Tracks* oder *fest*), **Keylock** sowie Rückgängig/Wiederholen.

**Die Zeitleiste**
- **Übersicht (oben):** der komplette Mix mit den Titeln aller Tracks. Der weiße Rahmen zeigt den sichtbaren Ausschnitt.
- **Zoomen:** Mit dem Mausrad zoomst du genau an der Stelle, auf die die Maus zeigt; Umschalt + Mausrad blättert.
- **Deck 1 und Deck 2:** Die Tracks wechseln sich wie an einem DJ-Pult ab. Die Regler links zeigen Lautstärke, Höhen, Mitten, Tiefen, Bass und Filter an der aktuellen Position.
- **Lila Reiter:** ein Übergang. Ziehen verschiebt ihn, die rechte Kante ändert die Länge – alles rastet auf Takte ein.
- **Weiße Linien:** die Kurven des Übergangs, direkt auf der Wellenform bearbeitbar.
- **Tempo-Spur (unten, orange):** das Mix-Tempo über die Zeit.

Standardmäßig beginnt ein Übergang am Ende des letzten Höhepunkts von Track A, dauert 16 Takte und läuft in das Intro von Track B.

### Einen Übergang gestalten

![Einstellungen eines Übergangs](docs/screens/transition.png)

- **Preset, Länge, Start in Track A, Einstieg Track B** – die wichtigsten Einstellungen auf einen Blick. **Übergang vorhören** spielt nur diese Stelle.
- **Kopieren / Einfügen** (oben rechts im Übergang): einen fertigen Übergang auf einen anderen legen – mit dem Häkchen **mit Länge & Position** auch Länge und Mixpunkte.
- **Tempo-Wechsel:** Die Tempo-Range läuft *vor*, *im* oder *nach* dem Übergang.
- **Echo-Out:** Track A klingt mit einem taktsynchronen Echo aus.
- **Kurven je Spur:** Für Lautstärke, Bass, Tiefen, Mitten, Höhen und Filter wählst du *Keine*, *Crossfade*, *Einblenden*, *Ausblenden*, *Swap*, *Swap-Fade* oder *Manuell*.
- **Feinabstimmung:** Start und Einstieg beatweise, Phase und Grid von Track B in Millisekunden, **Auf alle Übergänge** und eigene Presets.

**Kurven auf der Wellenform:** Punkt ziehen verschiebt ihn (rastet auf Beats, mit Umschalt frei), ein Klick setzt einen neuen Punkt, die Raute in der Mitte biegt die Kurve, ein Doppelklick löscht den Punkt.

**Mitgelieferte Presets:** Bass-Swap, Crossfade, Höhen zuerst, Bass zuerst, Filter-Fade, Echo-Out und Quick Cut. Über **Automix** setzt du alle Übergänge auf einmal.

### Playlist

![Playlist](docs/screens/playlist.png)

Der Reiter **Playlist** zeigt alle Tracks des Mixes mit Übergang, Länge, Tonart-Match, BPM und Tempoänderung. Mit dem **Faktor ½× / 1× / 2×** mischst du Tracks in halbem oder doppeltem Tempo (Half-/Double-Time).

### Mix rendern

Oben rechts in der Leiste wählst du das Format (MP3 320/256/192 kbit/s oder WAV 16 Bit), die Master-Absenkung und klickst **Rendern**. 7evenMIX rechnet schneller als in Echtzeit und speichert die Datei direkt.

**Bereich rendern:** Ziehst du oben im Zeitlineal einen Bereich auf, wird nur dieser Ausschnitt gerendert – praktisch, um Übergänge schnell zu testen. ✕ oder Esc heben ihn wieder auf.

![Render-Bereich im Mix](docs/screens/render-range.png)

 **Tracklist (.txt)** erzeugt eine Titelliste mit Zeitmarken – passend für SoundCloud, Mixcloud oder YouTube.

---

## Podcasts

![Podcast-Serie mit Folgen](docs/screens/podcast-library.png)

Unter **Podcasts** legst du eine Serie an, zum Beispiel „Bass Talk“. Die erste Folge entsteht automatisch, jede weitere über **+ Neue Folge hinzufügen**. Jede Folge ist ein eigener Mix mit eigenen Tracks.

<p align="center"><img src="docs/screens/new-episode.png" alt="Neue Folge anlegen" width="560"></p>

Beim Anlegen einer neuen Folge werden **Intro und Outro der vorherigen Folge übernommen**. Zusätzlich fragt 7evenMIX, ob auch die übrigen Einstellungen übernommen werden sollen – Übergangs-Vorlage, Tempo-Modus, Keylock und Lautstärke der Musik unter Sprache.

![Podcast-Reiter im Mix](docs/screens/podcast.png)

Im Mix einer Folge gibt es den Reiter **Podcast**:

- **Intro:** Die Musik kommt leise und gedämpft „aus der Tiefe“ hervor, während du sprichst, und baut sich nach dem Sprachende voll auf. *Musik setzt ein* und *Aufbau danach* stellen das Timing ein.
- **Outro:** Der letzte Track blendet sanft unter das Outro aus. Standardmäßig beginnt es am Ende des letzten Höhepunkts und lässt sich in 4-Takt-Schritten verschieben.
- **Sprachspur:** Sprachclips an beliebiger Stelle im Mix – die Musik wird darunter automatisch leiser (Ducking). Wie stark, stellst du rechts ein.

In der Zeitleiste erscheinen Sprachteile als lila Blöcke. Für DJ-Sets lassen sich die Podcast-Funktionen in den Einstellungen ebenfalls einschalten.

---

## 7evenMIX Mobile für Android

![7evenMIX Mobile: Tracks, Beatgrid, Reihenfolge und Mix](docs/screens/mobile/de/hero.png)

<img src="docs/screens/mobile/qr-apk.png" alt="QR-Code zum Herunterladen von 7evenMIX Mobile" width="150" align="right">

Die gleichen vier Schritte auf dem Handy: Tracks hinzufügen, Beatgrids prüfen, ordnen und mixen, dann direkt auf dem Gerät rendern. Offline und ohne Konto.

- **Analyse auf dem Handy:** Tempo, Beatgrid und Tonart, abgestimmt auf harte, schnelle Musik
- **Mix-Editor im Querformat** mit Kurven, Tempo-Wechseln, Effekten und Vocal-Drops
- **Rendern als MP3 oder WAV**, mit Tracklist und Zeitmarken
- **Snippet, Story und Reel:** ein kurzer Teaser aller Übergänge, als Audio oder als 9:16-Video mit Cover und Tracklist
- **SmartSync** mit 7evenMIX auf dem PC (siehe unten)

**Download:** Scanne den QR-Code mit dem Handy oder lade die APK unter [7evenMIX Mobile Releases](https://github.com/digital7even/7even-mix-mobile/releases/latest). Android 6 oder neuer. Mehr im [Repository von 7evenMIX Mobile](https://github.com/digital7even/7even-mix-mobile).

<br clear="right">

## SmartSync mit dem Handy

Mit **SmartSync** gleichst du ausgewählte Playlists samt Mix direkt mit 7evenMIX Mobile auf deinem Android-Handy ab, ohne Cloud, sobald PC und Handy im selben WLAN sind.

- **Koppeln:** Einstellungen → SmartSync → *Handy koppeln*. Am Handy auf der Startseite *SmartSync* antippen und den QR-Code scannen oder den 6-stelligen Code eingeben. Die Verbindung ist verschlüsselt, danach ist kein Code mehr nötig.
- **Auswahl:** Du bestimmst, welche Playlists abgeglichen werden. Die Auswahl gilt auf beiden Geräten. Neue Tracks in diesen Playlists kommen auf beiden Seiten mit, auch die Audio-Dateien (wahlweise nur die Tracks der Mixe, alle Tracks oder kein Audio). Tracks vom Handy landen am PC in *Musik/7evenMIX SmartSync* (änderbar).
- **Automatisch oder von Hand:** Abgeglichen wird, sobald beide Geräte im WLAN sind und 7evenMIX offen ist, nie während der Wiedergabe oder eines Exports. Wurde derselbe Mix auf beiden Seiten geändert, fragt das Handy, welche Fassung gilt.
- **Podcasts** bleiben am PC und werden nicht abgeglichen.
- Windows fragt beim ersten Koppeln eventuell, ob 7evenMIX im Netzwerk erreichbar sein darf, das bitte erlauben.

## Einstellungen

<p align="center"><img src="docs/screens/settings.png" alt="Einstellungen" width="560"></p>

Über das **Zahnrad** rechts oben, gegliedert in ein Seitenmenü:

- **Allgemeines:** Sprache (Deutsch oder Englisch), Analyse, Speicherort für Mixe (jedes Mal fragen oder fester Ordner – vorhandene Dateien werden nie überschrieben), Podcast-Funktionen auch für DJ-Sets und **Funktionen freischalten** per Key
- **Sound & Wiedergabe:** Ausgabegerät, Latenz/Puffer und ein Ausgleich in Millisekunden (z. B. für Bluetooth-Kopfhörer)
- **Eigene Presets:** alle eigenen Übergangs-Presets, einzeln oder zusammen exportieren und importieren
- **Cloud Backup:** Sync über einen Cloud-Ordner wie Dropbox, OneDrive, Google Drive oder Nextcloud
- **System & Diagnose:** Diagnosetest, Fehlerbericht, Anwendung zurücksetzen, Versionsnummer

### Diagnosetest

<p align="center"><img src="docs/screens/diagnose.png" alt="Diagnosetest" width="560"></p>

Prüft in etwa 15 Sekunden Computer, Speicher, Bibliothek, Audioausgabe und die Wiedergabe-Leistung unter Last und gibt Empfehlungen. Der Bericht lässt sich als Textdatei exportieren.

### Fehlerbericht

<p align="center"><img src="docs/screens/error-report.png" alt="Fehlerbericht exportieren" width="560"></p>

Wenn etwas nicht funktioniert, beschreibe kurz, was passiert ist, und klicke **Fehlerbericht exportieren**. 7evenMIX speichert eine Textdatei mit App-Version, Betriebssystem, Prozessor, Arbeitsspeicher, Grafikkarte, Audio-Geräten und -Treibern, dem aktuellen Mix und deinen letzten Schritten. Audiodateien sind nicht enthalten, und dein Benutzerordner wird unkenntlich gemacht. Mit **Nur letzten Track protokollieren** entsteht stattdessen ein kurzer Bericht nur zum zuletzt korrigierten Track – mit den Werten der Analyse und deinen Korrekturen. Am besten hängst du die Audiodatei mit an. Die Datei kannst du einem [Issue](../../issues) anhängen.

---

## Tastenkürzel

| Taste | Funktion |
| --- | --- |
| Leertaste | Abspielen / Stopp (im Mix und in den Track-Details) |
| Strg + Z | Rückgängig |
| Strg + Y oder Strg + Umschalt + Z | Wiederholen |
| Mausrad | Zeitleiste an der Mausposition zoomen |
| Umschalt + Mausrad | Zeitleiste scrollen |
| Umschalt beim Ziehen | Kurvenpunkt frei setzen (ohne Raster) |
| Doppelklick auf einen Punkt / Grid-Marker | Punkt bzw. Marker entfernen |

---

## Häufige Fragen

**Werden meine Tracks irgendwo hochgeladen?**
Nein. Analyse, Wiedergabe und Rendern laufen vollständig auf deinem Rechner. 7evenMIX fragt nur bei GitHub nach, ob es eine neue Version gibt.

**Wo speichert 7evenMIX Bibliothek und Mixe?**
Unter Windows in `%APPDATA%\7evenMIX`, unter Linux in `~/.config/7evenMIX`. Deine Audiodateien bleiben an ihrem Ort.

**Ein Track lässt sich nicht mehr abspielen.**
Vermutlich wurde die Datei verschoben oder umbenannt. Füge sie einfach erneut hinzu.

**Das Tempo wurde doppelt oder halb so schnell erkannt.**
Prüfe den BPM-Bereich in der Bibliothek oder korrigiere den Track mit **÷2** bzw. **×2**.

**Funktioniert 7evenMIX auch mit langsameren Genres?**
Ja. Stelle einen passenden BPM-Bereich ein (z. B. 70–140 für House oder Hip-Hop) und analysiere die Tracks neu.

**Gibt es eine Mac-Version?**
Derzeit nicht – 7evenMIX gibt es für Windows und Linux.

---

## Für Entwickler: selbst bauen

Voraussetzung: [Node.js](https://nodejs.org) 20 oder neuer.

```bash
npm install
npm start            # App im Entwicklungsmodus starten
npm test             # Analyse-Tests
npm run dist         # Windows: Installer und portable EXE unter dist/
npm run dist:linux   # Linux: AppImage und .deb unter dist/
```

Jeder Push auf `main`, der Programmcode ändert, baut über GitHub Actions automatisch eine neue Version für Windows und Linux und veröffentlicht sie unter Releases.

| Pfad | Inhalt |
| --- | --- |
| `src/main.js` | Hauptprozess: Fenster, Dateizugriff, Speichern, Updater |
| `src/preload.js` | Schmale, abgesicherte Brücke zwischen Oberfläche und System |
| `src/ui/index.src.html` | Oberfläche, Mix-Engine, Wiedergabe und Export |
| `src/ui/analysis.js` | Analyse und Time-Stretching (eigener Worker-Thread) |
| `scripts/build-ui.js` | Setzt die Oberfläche nach `src/app/` zusammen |
| `test/` | Automatische Tests der Analyse |
| `build/` | Programm-Icon, Installer-Grafiken und Lizenztext |
| `docs/` | Bilder für diese Seite |

Technik: Electron, Web Audio API (Offline-Rendering), Web Worker, IndexedDB, electron-updater.

---

## Lizenz

7evenMIX ist Open Source unter der [MIT-Lizenz](LICENSE).
© 2026 Digital7even

Verwendete Komponenten:
- [Electron](https://www.electronjs.org) – MIT-Lizenz
- [electron-updater](https://github.com/electron-userland/electron-builder) – MIT-Lizenz
- [Poppins](https://github.com/itfoundry/Poppins) – SIL Open Font License 1.1 (`assets/fonts/OFL.txt`)
- [lamejs](https://github.com/zhuker/lamejs) (MP3-Encoder) – LGPL 3.0, als eigenständige Datei eingebunden
- [Signalsmith Stretch](https://github.com/Signalsmith-Audio/signalsmith-stretch) (Keylock) – MIT-Lizenz
