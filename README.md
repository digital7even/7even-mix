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

<p align="center"><b>Komplette DJ-Mixe planen, beatgenau überblenden und als MP3 oder WAV rendern.</b><br>
Für Windows 10 und 11 · läuft komplett lokal · keine Anmeldung</p>

<p align="center"><a href="../../releases/latest"><b>Neueste Version herunterladen</b></a></p>

![7evenMIX Mix-Editor](docs/screenshot-mix.png)

## Was 7evenMIX kann

**Bibliothek**
- Tracks per Drag & Drop oder Dateiauswahl hinzufügen: MP3, WAV, FLAC, AIFF, M4A, OGG
- Ordner anlegen, Tracks hineinziehen, ganze Ordner auf einmal analysieren
- Sortieren und Suchen nach Titel, Artist, BPM oder Tonart
- Bewertung, Kommentar und Gain-Korrektur pro Track
- Die Audiodateien bleiben, wo sie sind; 7evenMIX merkt sich nur den Pfad

**Analyse**
- Tempo (BPM), Beatgrid und Downbeat – optimiert für schnelle Musik von 140 bis 220 BPM, wahlweise 70–140, 80–160 oder 90–180
- Tonart in klassischer, Camelot- und Open-Key-Schreibweise
- Lautheit (LUFS integriert), Peak und automatischer Gain-Ausgleich auf eine Ziel-Lautheit
- Energie-Einschätzung von 1 bis 10
- Farbige Wellenform (Bässe, Mitten, Höhen) mit Grid-Kontrolle über 4 Takte
- **Flex-Grid:** Tracks mit Tempowechsel werden erkannt und bekommen ein Grid mit Markern, das dem Tempoverlauf folgt
- Abschnitte: Kick-Passagen und Breakdowns werden markiert und als Sprungpunkte für Übergänge angeboten

**Selbst nachjustieren**
- BPM in 0,01-Schritten, halbieren, verdoppeln, runden
- Beatgrid millisekundengenau verschieben, Downbeat um einzelne Beats versetzen
- Flex-Grid-Marker per Ziehen setzen oder verschieben, per Doppelklick entfernen, mit einem Klick zurück zum festen Grid

**Mix-Editor**
- Studio-Zeitleiste mit zwei Decks: Tracks wechseln sich ab, jeder Übergang ist ein eigener Bereich mit Reiter
- Übersicht über den ganzen Mix, Zoom (Strg + Mausrad) und Scrollen mit dem Mausrad
- Deck-Regler zeigen an der Abspielposition Lautstärke, Höhen, Mitten, Tiefen, Bass und Filter
- **Tempo-Spur:** Das Mix-Tempo folgt den Tracks und steigt oder fällt in einer Rampe über 4 bis 32 Takte – vor, während oder nach dem Übergang. Alternativ ein festes Tempo für den ganzen Mix
- Pro Track Faktor ½× oder 2× (Half- und Double-Time) für große Tempounterschiede
- **Keylock:** Die Tonhöhe bleibt beim Angleichen des Tempos erhalten, auch in Tempo-Rampen (abschaltbar)
- Übergänge über 1 bis 64 Takte; Länge und Position direkt auf der Zeitleiste ziehen oder takt- und beatgenau einstellen
- Phasenkorrektur pro Übergang in Millisekunden
- Für jede Spur – **Lautstärke, Bass, Tiefen, Mitten, Höhen, Filter** – ein Modus: Keine, Crossfade, Einblenden, Ausblenden, Swap, Swap-Fade oder Manuell, jeweils mit einstellbarer Länge bzw. Position
- Eigene Kurven direkt auf den Wellenformen: Punkte setzen und ziehen, Segmente per Raute biegen
- **Echo-Out:** Track A mit Beat-synchronem Echo (½, ¾, 1 oder 2 Beats, einstellbares Feedback) ausklingen lassen
- Übergänge mit einem Klick an einen Breakdown oder Kick-Einsatz von Track A bzw. B legen
- Presets: Bass-Swap, Crossfade, Höhen zuerst, Bass zuerst, Filter-Fade, Echo-Out, Quick Cut
- Eigene Presets speichern, Übergänge kopieren und einfügen – auf Wunsch mit Länge und Mixpunkten
- Ein Preset mit einem Klick auf alle Übergänge des Sets legen
- Harmonie-Anzeige zwischen zwei Tracks und Warnung bei überlappenden Übergängen
- Rückgängig und Wiederholen für jede Änderung

**Export**
- Der ganze Mix wird offline gerendert und direkt auf die Festplatte geschrieben
- MP3 mit 192, 256 oder 320 kbit/s oder WAV 16 Bit / 44,1 kHz
- Tracklist mit Zeitmarken als Textdatei

## Installation

1. Unter [Releases](../../releases/latest) `7evenMIX-Setup-<Version>.exe` herunterladen.
2. Die Datei starten und dem Assistenten folgen.

Ohne Installation geht es mit `7evenMIX-<Version>-portable.exe`: einfach herunterladen und starten.

> Windows SmartScreen zeigt beim ersten Start eventuell „Der Computer wurde durch Windows geschützt“, weil die Anwendung (noch) nicht digital signiert ist. Mit **Weitere Informationen → Trotzdem ausführen** startet 7evenMIX.

**Systemvoraussetzungen:** Windows 10 oder 11 (64 Bit), 8 GB RAM empfohlen für lange Sets.

## Erste Schritte

1. **Bibliothek:** Tracks hineinziehen. Die Analyse startet automatisch.
2. **Prüfen:** Einen Track anklicken und im Grid-Ausschnitt kontrollieren, ob die Linien auf den Kicks liegen. Falls nicht: Grid oder Downbeat verschieben.
3. **Mix-Editor:** Tracks hinzufügen, unter *Playlist* per Drag & Drop sortieren, unter *Automix* ein Preset und die Taktlänge wählen.
4. **Feinschliff:** Einen Übergang anklicken. Unten pro Spur einen Modus wählen (z. B. *Bass → Swap 50 %*) oder auf der Zeitleiste eigene Kurven zeichnen. Unter *Tempo-Übergang* festlegen, wann sich das Tempo zum nächsten Track hin bewegt. Mit *Übergang vorhören* direkt kontrollieren.
5. **Rendern:** Format wählen, *Rendern* klicken, Speicherort angeben.

| Tastenkürzel | Funktion |
| --- | --- |
| Leertaste | Abspielen / Pause im Mix-Editor |
| Strg + Z | Rückgängig |
| Strg + Y / Strg + Umschalt + Z | Wiederholen |
| Strg + Mausrad | Zeitleiste zoomen |
| Mausrad | Zeitleiste scrollen |
| Umschalt beim Ziehen | Kurvenpunkt oder Übergang frei setzen (ohne Raster) |
| Raute in der Segmentmitte ziehen | Kurve biegen |
| Doppelklick auf Punkt | Kurvenpunkt löschen |

![Bibliothek](docs/screenshot-library.png)

## Gut zu wissen

- **Keylock:** Ist im Mix-Editor standardmäßig an. Beim Abspielen rechnet 7evenMIX die Tracks kurz vor. Ohne Keylock ändert sich die Tonhöhe mit dem Tempo, wie bei einem Plattenspieler.
- **Tempo-Spur:** Die BPM-Kurve unter den Decks zeigt das Mix-Tempo. Am besten klingen Sets, in denen das Tempo von Track zu Track schrittweise steigt; für große Sprünge eignen sich Echo-Out oder der ½×/2×-Faktor.
- **Datenschutz:** Alle Analysen und Renderings laufen auf deinem Rechner. Es werden keine Daten übertragen.
- **Gespeicherte Daten** (Bibliothek, Mixe, Presets) liegen im Benutzerprofil unter `%APPDATA%\7evenMIX`. Werden Audiodateien verschoben, findet 7evenMIX sie nicht mehr; dann den Track einfach neu hinzufügen.
- Die Analyse ist für Musik mit festem Tempo ausgelegt (Hardstyle, Hardcore, Drum & Bass, Techno, House …). Für langsamere Musik in der Bibliothek einen anderen BPM-Bereich wählen. Tracks mit Tempowechsel erhalten automatisch ein Flex-Grid (in der Bibliothek mit „~“ vor dem BPM-Wert gekennzeichnet).

## Selbst bauen

Voraussetzung: [Node.js](https://nodejs.org) 20 oder neuer.

```bash
npm install
npm start          # App im Entwicklungsmodus starten
npm test           # Analyse-Tests
npm run dist       # Installer und portable EXE unter dist/
```

Jeder Push auf `main` baut über GitHub Actions automatisch eine neue Version und veröffentlicht sie unter Releases.

### Aufbau

| Pfad | Inhalt |
| --- | --- |
| `src/main.js` | Hauptprozess: Fenster, Dateizugriff, Speichern-Dialoge |
| `src/preload.js` | Schmale, abgesicherte Brücke zwischen Oberfläche und Windows |
| `src/ui/index.src.html` | Oberfläche, Mix-Engine, Wiedergabe und Export |
| `src/ui/analysis.js` | Analyse (läuft in einem eigenen Worker-Thread) |
| `scripts/build-ui.js` | Setzt die Oberfläche nach `src/app/` zusammen |
| `assets/` | Icon, Schriftzug, Schriften |
| `build/` | Programm-Icon für Windows |

Technik: Electron, Web Audio API (Offline-Rendering), Web Worker, IndexedDB.

## Lizenz

© 2026 digital7even. Alle Rechte vorbehalten.

Verwendete Komponenten:
- [Electron](https://www.electronjs.org) – MIT-Lizenz
- [Poppins](https://github.com/itfoundry/Poppins) – SIL Open Font License 1.1 (`assets/fonts/OFL.txt`)
- [lamejs](https://github.com/zhuker/lamejs) (MP3-Encoder) – LGPL 3.0, als eigenständige Datei eingebunden
