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
Für Windows 10 und 11 · läuft komplett auf deinem Rechner · keine Anmeldung, kein Abo</p>

<p align="center"><a href="../../releases/latest"><b>⬇ Neueste Version herunterladen</b></a></p>

![Der Mix-Editor von 7evenMIX](docs/screens/editor.png)

---

## Worum geht es?

7evenMIX ist für alle, die einen fertigen DJ-Mix am Rechner bauen möchten – ohne Controller und ohne ihn live in einem Rutsch aufnehmen zu müssen. Du legst deine Tracks in eine Reihenfolge, 7evenMIX erkennt Tempo, Beatgrid und Tonart und legt die Übergänge automatisch taktgenau übereinander. Anschließend formst du jeden Übergang so, wie du ihn am Pult fahren würdest: Bass tauschen, Höhen einblenden, Filter aufziehen, Echo-Out. Am Ende rendert 7evenMIX den kompletten Mix als eine Datei.

Besonders zugeschnitten ist 7evenMIX auf schnelle elektronische Musik zwischen **140 und 220 BPM** – Hardstyle, Hardcore, Uptempo, Drum & Bass. Langsamere Genres funktionieren genauso, wenn du den BPM-Bereich umstellst.

**Auf einen Blick**

- Automatische Analyse: BPM, Beatgrid, Downbeat, Tonart, Lautheit, Energie, Breakdowns
- Bibliothek mit Ordnern, Suche und Sortierung
- Studio-Zeitleiste mit zwei Decks und Kurven direkt auf der Wellenform
- Tempo-Spur: das Tempo steigt von Track zu Track in sauberen Rampen
- Keylock, Flex-Grid, Echo-Out, Half-/Double-Time
- Presets, Kopieren & Einfügen von Übergängen, Rückgängig/Wiederholen
- Export als MP3 (bis 320 kbit/s) oder WAV, dazu eine Tracklist mit Zeitmarken

---

## Installation

1. Unter [Releases](../../releases/latest) die Datei **`7evenMIX-Setup-<Version>.exe`** herunterladen.
2. Doppelklick auf die Datei und dem Assistenten folgen. 7evenMIX erscheint danach im Startmenü und auf dem Desktop.

Lieber ohne Installation? Dann **`7evenMIX-<Version>-portable.exe`** herunterladen – zum Beispiel auf einen USB-Stick – und direkt starten.

> **Hinweis zu Windows SmartScreen:** Beim ersten Start kann „Der Computer wurde durch Windows geschützt“ erscheinen, weil die Anwendung (noch) nicht digital signiert ist. Klicke auf **Weitere Informationen → Trotzdem ausführen**. Danach startet 7evenMIX ganz normal.

**Systemvoraussetzungen:** Windows 10 oder 11 (64 Bit). Für lange Sets (über eine Stunde) sind 8 GB Arbeitsspeicher empfehlenswert.

**Updates:** Neue Versionen erscheinen unter [Releases](../../releases). Einfach den neuen Installer ausführen – deine Bibliothek, Mixe und Presets bleiben erhalten.

---

## Die Startseite

![Startseite](docs/screens/start.png)

Beim Öffnen landest du auf der Startseite. Sie zeigt in Kurzform, was 7evenMIX kann, und bringt dich mit **Tracks hinzufügen** direkt in die Bibliothek oder mit **Zum Mix-Editor** zu deinem aktuellen Mix. Oben in der Leiste wechselst du jederzeit zwischen **Start**, **Bibliothek** und **Mix-Editor**.

![Funktionen im Überblick](docs/screens/features.png)

Weiter unten findest du alle Funktionen im Überblick. Unter **„Wie die Analyse arbeitet“** steht eine kurze, verständliche Erklärung, wie 7evenMIX Tempo, Grid und Tonart bestimmt.

---

## Die Bibliothek

![Bibliothek mit Ordnern](docs/screens/library.png)

Hier sammelst du alle Tracks, die du für deine Mixe verwenden willst.

**Tracks hinzufügen**
- Audiodateien einfach in das gestrichelte Feld ziehen – oder auf **Tracks hinzufügen** klicken.
- Unterstützt werden MP3, WAV, FLAC, AIFF, M4A und OGG.
- Die Analyse startet sofort im Hintergrund. In der Spalte *Status* siehst du den Fortschritt; du kannst währenddessen normal weiterarbeiten.
- Die Dateien bleiben, wo sie sind. 7evenMIX merkt sich nur den Speicherort – es wird nichts kopiert.

**Ordner**
- Links legst du unter *Neuer Ordner* eigene Ordner an, z. B. „Warm-up“ oder „Hardstyle Set“.
- Tracks ziehst du per Drag & Drop in einen Ordner. Neue Tracks landen automatisch im gerade gewählten Ordner.
- **Ordner analysieren** analysiert alle Tracks im Ordner (neu).

**Suchen, sortieren, auswählen**
- Das Suchfeld durchsucht Titel, Artist, Tonart und BPM.
- Ein Klick auf eine Spaltenüberschrift sortiert die Tabelle, ein zweiter Klick dreht die Reihenfolge um.
- Mit den Häkchen wählst du mehrere Tracks aus und schickst sie mit **Auswahl zum Mix** in den Mix-Editor. Einzelne Tracks gehen über **+ Mix**.

**Was die Spalten bedeuten**

| Spalte | Bedeutung |
| --- | --- |
| **BPM** | Tempo des Tracks. Ein „~“ davor heißt: Das Tempo ändert sich im Track, er hat ein Flex-Grid. |
| **Key** | Tonart in Camelot-Schreibweise (z. B. 8A = A-Moll). Die Farbe hilft, passende Tonarten schnell zu erkennen. |
| **Länge** | Spieldauer |
| **Energie** | Grobe Einschätzung von 1 (ruhig) bis 10 (sehr energiegeladen) |
| **LUFS** | Gemessene Lautheit nach dem Rundfunkstandard ITU-R BS.1770 |
| **Peak** | Lautester Spitzenwert in dBFS |
| **Gain** | Wie stark 7evenMIX den Track anhebt oder absenkt, damit alle Tracks gleich laut klingen |
| **Bewertung** | Deine eigenen Sterne |

Oben rechts stellst du den **BPM-Bereich** ein (Standard 140–220, für langsamere Musik z. B. 70–140) und die **Ziel-Lautheit**, auf die alle Tracks angeglichen werden.

---

## Track-Details und Beatgrid prüfen

![Track-Details mit Grid-Ansicht](docs/screens/inspector.png)

Klickst du einen Track in der Tabelle an, öffnen sich darunter seine Details.

- **Obere Wellenform:** der ganze Track. Ein Klick wählt den Ausschnitt für die Grid-Ansicht darunter. Pinke Streifen markieren Passagen mit Kick, helle Streifen Breakdowns.
- **Grid-Ansicht (4 Takte):** Hier siehst du, ob das Beatgrid stimmt. Jede Linie sollte genau am Anfang eines Kicks liegen; die dicken, nummerierten Linien sind Taktanfänge (die „1“).
- **Vorhören / Ab Downbeat:** spielt den Track ab der gewählten Stelle bzw. ab dem ersten Downbeat.
- **Kennzahlen:** BPM, Tonart (mit Open-Key-Notation), Länge in Takten, Lautheit, Peak, Energie, Position des ersten Downbeats und wie sicher die Tonart erkannt wurde.

**Falls etwas nicht passt**

| Problem | Lösung |
| --- | --- |
| Tempo halb oder doppelt so schnell erkannt | **÷2** bzw. **×2** |
| Tempo minimal daneben | **−0,01 / +0,01** oder einen Wert direkt eintippen; **runden** setzt auf ganze BPM |
| Linien liegen kurz vor oder nach den Kicks | **Beatgrid** in 1- oder 10-ms-Schritten verschieben |
| Die „1“ liegt nicht am Taktanfang | **Downbeat** um einen Beat nach vorne oder hinten setzen |
| Track wird ungleich laut | **Gain-Korrektur** in dB |
| Alles wieder wie nach der Analyse | **Grid aus Analyse** |

**Flex-Grid für Tracks mit Tempowechsel:** Ändert sich das Tempo innerhalb eines Tracks, setzt 7evenMIX automatisch Grid-Marker, sodass das Raster dem Tempoverlauf folgt. Du kannst auch selbst eine Linie in der Grid-Ansicht anfassen und auf den richtigen Kick ziehen – dabei entsteht ein Marker. Doppelklick entfernt ihn wieder, **Festes Grid** macht aus dem Flex-Grid wieder ein durchgehendes Raster.

---

## Der Mix-Editor

![Mix-Editor mit Zeitleiste](docs/screens/editor.png)

Das Herzstück von 7evenMIX. Ganz oben verwaltest du deine Mixe:

- **Mix wählen, umbenennen, Neu, Löschen** – du kannst beliebig viele Mixe anlegen.
- **Tempo:** *Tempo-Spur (folgt den Tracks)* lässt das Tempo von Track zu Track mitwandern. *Festes Tempo* spielt den ganzen Mix in einem BPM-Wert, den du daneben einträgst.
- **Keylock:** Ist er an, bleibt die Tonhöhe beim Tempo-Angleichen gleich. Ohne Keylock verhält sich das Tempo wie bei einem Plattenspieler: schneller = höher.
- **Rückgängig / Wiederholen** für jeden Arbeitsschritt.

### Die Zeitleiste

![Zeitleiste mit Übergang und Tempo-Spur](docs/screens/timeline.png)

- **Übersicht (ganz oben):** der komplette Mix als Balken. Der weiße Rahmen zeigt, welcher Ausschnitt gerade groß zu sehen ist – einfach hineinklicken, um zu springen.
- **Deck 1 und Deck 2:** Die Tracks wechseln sich auf den beiden Decks ab, genau wie an einem DJ-Pult. Links zeigen die Regler, was an der aktuellen Abspielposition passiert (Lautstärke, Höhen, Mitten, Tiefen, Bass, Filter).
- **Lila Reiter:** markiert einen Übergang mit Nummer, Preset und Länge. Den Reiter ziehen verschiebt den Übergang, seine rechte Kante ändert die Länge. Alles rastet auf Takte ein.
- **Weiße Linien:** die Kurven des Übergangs (siehe unten).
- **Tempo-Spur (unten, orange):** zeigt das Mix-Tempo in BPM über die Zeit.
- **Zahlen über der Wellenform:** Taktnummern des jeweiligen Tracks.

Darunter liegt die Transportleiste: **Abspielen/Stopp**, **⏮ ⏭** springt zum vorigen/nächsten Übergang, **−/+** zoomt, **Übergang** zoomt auf den gewählten Übergang, **Ganzer Mix** zeigt alles.

![Der ganze Mix im Überblick](docs/screens/overview.png)

### Einen Übergang gestalten

![Einstellungen eines Übergangs](docs/screens/transition.png)

Klickst du einen Übergang an (oder springst mit ⏮ ⏭), erscheinen unten unter **Übergang** alle Einstellungen dafür.

**Kopfzeile:** Welcher Track geht in welchen über, ob die Tonarten harmonieren (grün = *harmonisch*, rot = *Tonart-Clash*) und wie sich das Tempo verändert. **Übergang vorhören** spielt nur diese Stelle mit etwas Vorlauf ab.

**Länge und Position**
- **1 – 64 Takte:** wie lang beide Tracks übereinander laufen.
- **Position:** wo in Track A der Übergang beginnt – takt- oder beatweise verschiebbar. „(auto)“ heißt, 7evenMIX hat die Stelle selbst gewählt.
- **Einstieg B:** an welcher Stelle Track B einsetzt.
- **Phase B / Grid B:** Feinkorrektur in Millisekunden, falls die Kicks nicht ganz exakt übereinander liegen.

**Tempo-Übergang**
Unterscheiden sich die beiden Tracks im Tempo, wandert das Mix-Tempo in einer Rampe vom einen zum anderen:
- **Vor dem Übergang:** Track A wird schon vorher langsam auf das Tempo von Track B gebracht – im Übergang laufen dann beide im Originaltempo von B.
- **Im Übergang:** Das Tempo wandert, während beide Tracks laufen.
- **Nach dem Übergang:** Track B startet im Tempo von A und läuft danach in sein eigenes Tempo.
- **Rampe 4 / 8 / 16 / 32 Takte:** wie sanft die Änderung ist.

> **Tipp:** Am natürlichsten klingt ein Set, in dem das Tempo von Track zu Track schrittweise steigt – etwa 150 → 155 → 160. Für große Sprünge eignen sich Echo-Out oder der ½×/2×-Faktor in der Playlist.

**Echo-Out**
Track A läuft mit einem taktsynchronen Echo aus – ideal für harte Wechsel oder große Tempounterschiede.
- **Start:** an welcher Stelle im Übergang das Echo einsetzt (in Prozent).
- **Echo:** Abstand der Wiederholungen – ½, ¾, 1 oder 2 Beats.
- **Feedback:** wie lange das Echo nachklingt.

**Abschnitte A / B**
7evenMIX erkennt Kick-Passagen und Breakdowns (z. B. „Break T62“ = Breakdown ab Takt 62). Ein Klick auf einen dieser Knöpfe legt den Übergang genau an diese Stelle – praktisch, um den Mix in einen Breakdown hinein oder aus einem heraus zu planen.

### Kurven: Lautstärke, Bass, Tiefen, Mitten, Höhen, Filter

Für jede dieser sechs Spuren wählst du einen **Modus**:

| Modus | Was passiert |
| --- | --- |
| **Keine** | Die Spur bleibt unverändert |
| **Crossfade** | Track A wird gleichmäßig leiser, Track B gleichmäßig lauter |
| **Einblenden / Ausblenden** | Nur Track B kommt herein bzw. nur Track A geht heraus |
| **Swap** | Hartes Umschalten an einer Stelle – klassisch für den Bass-Swap |
| **Swap-Fade** | Wie Swap, aber mit kurzem Fade |
| **Manuell** | Du zeichnest die Kurve selbst |

Bei Swap und Crossfade bestimmt der Schieberegler, **wo** im Übergang der Wechsel passiert.

**Kurven direkt auf der Wellenform bearbeiten**
- Punkt ziehen → verschieben (rastet auf Beats ein; mit **Umschalt** frei).
- In den Übergang klicken → neuen Punkt setzen.
- Die kleine Raute in der Mitte eines Segments ziehen → Kurve biegen (z. B. für sanfte, logarithmische Fades).
- Doppelklick auf einen Punkt → löschen.

Die Kurve der aktiven Spur ist weiß hervorgehoben; mit einem Klick auf eine andere Spur (z. B. *Bass*) bearbeitest du deren Kurve.

### Presets, Kopieren und Einfügen

- **Mitgelieferte Presets:** *Bass-Swap*, *Crossfade*, *Höhen zuerst*, *Bass zuerst*, *Filter-Fade*, *Echo-Out*, *Quick Cut*.
- **Eigene Presets:** Übergang so einstellen, wie er dir gefällt, unten im Preset-Feld einen Namen eintragen und **Sichern**.
- **Kopieren / Einfügen:** Einen fertigen Übergang kopieren und auf einen anderen legen. Mit dem Häkchen **mit Länge & Position** werden auch Länge und Mixpunkte übernommen – ideal, wenn deine Tracks ähnlich aufgebaut sind.
- **Auf alle Übergänge:** überträgt den aktuellen Übergang auf das ganze Set.
- **Automix** (in der Transportleiste): Preset und Taktlänge wählen, **Auf alle** – und der komplette Mix ist in einem Klick vorbereitet.

### Echo-Out in der Zeitleiste

![Echo-Out-Übergang](docs/screens/echo.png)

Mit dem Preset *Echo-Out* tauschen Lautstärke und Bass gegen Ende des Übergangs, und Track A klingt mit einem Echo aus. Die lila Linie **ECHO** zeigt, wo das Echo einsetzt. Unten in der Tempo-Spur siehst du, wie das Tempo hier schon *vor* dem Übergang von 150 auf 156 BPM gestiegen ist.

---

## Die Playlist

![Playlist](docs/screens/playlist.png)

Unter dem Reiter **Playlist** siehst du alle Tracks des Mixes in ihrer Reihenfolge:

- **Reihenfolge ändern:** Zeilen per Drag & Drop verschieben.
- **Übergang danach:** welches Preset und welche Kurven der folgende Übergang nutzt.
- **Takte / Match:** Länge des Übergangs und ob die Tonarten zusammenpassen (grüner Punkt).
- **Faktor ½× / 1× / 2×:** spielt einen Track gedanklich in halbem oder doppeltem Tempo – so lässt sich z. B. ein 87-BPM-Track sauber mit 174 BPM mischen (Half-/Double-Time).
- **Tempo:** wie stark der Track im Mix schneller oder langsamer läuft als im Original (in Prozent, bei Rampen als Bereich).
- **×** entfernt einen Track aus dem Mix (nicht aus der Bibliothek).

---

## Mix rendern

![Mix rendern](docs/screens/render.png)

Ganz unten im Mix-Editor:

1. **Format** wählen: MP3 mit 320, 256 oder 192 kbit/s oder WAV (16 Bit, 44,1 kHz).
2. **Master** einstellen – eine leichte Absenkung (Standard −2 dB) schützt vor Übersteuerung.
3. **Rendern** klicken und einen Speicherort wählen.

7evenMIX rechnet den Mix offline – also schneller als in Echtzeit – und schreibt ihn direkt auf die Festplatte. Danach öffnet **Im Ordner zeigen** den Speicherort. **Tracklist (.txt)** erzeugt eine Titelliste mit Zeitmarken, perfekt für die Beschreibung auf SoundCloud, Mixcloud oder YouTube.

---

## Schritt für Schritt zum ersten Mix

1. **Tracks hinzufügen:** In der Bibliothek deine Tracks hineinziehen und die Analyse abwarten.
2. **Grid prüfen:** Einen Track anklicken und in der Grid-Ansicht schauen, ob die Linien auf den Kicks liegen. In den allermeisten Fällen passt alles schon.
3. **Mix zusammenstellen:** Tracks mit **+ Mix** in den Mix-Editor schicken und unter *Playlist* in die gewünschte Reihenfolge bringen.
4. **Automix:** In der Transportleiste ein Preset (z. B. *Bass-Swap*) und eine Länge (z. B. *16*) wählen und **Auf alle** klicken.
5. **Feinschliff:** Mit ⏮ ⏭ durch die Übergänge springen, mit **Übergang vorhören** anhören und Kurven, Tempo-Rampe oder Echo-Out anpassen.
6. **Rendern:** Format wählen, **Rendern** – fertig ist dein Mix.

Noch keine eigenen Tracks zur Hand? In einer leeren Bibliothek erzeugt **Demo-Tracks erzeugen** drei synthetische Tracks zum Ausprobieren.

---

## Tastenkürzel

| Taste | Funktion |
| --- | --- |
| Leertaste | Abspielen / Pause im Mix-Editor |
| Strg + Z | Rückgängig |
| Strg + Y oder Strg + Umschalt + Z | Wiederholen |
| Strg + Mausrad | Zeitleiste zoomen |
| Mausrad | Zeitleiste scrollen |
| Umschalt beim Ziehen | Kurvenpunkt oder Übergang frei setzen (ohne Raster) |
| Raute in der Segmentmitte ziehen | Kurve biegen |
| Doppelklick auf einen Punkt | Kurvenpunkt löschen |
| Doppelklick auf einen Grid-Marker | Marker entfernen |

---

## Häufige Fragen

**Werden meine Tracks irgendwo hochgeladen?**
Nein. Analyse, Wiedergabe und Rendern laufen vollständig auf deinem Rechner. 7evenMIX überträgt keine Daten.

**Wo speichert 7evenMIX meine Bibliothek und Mixe?**
Im Benutzerprofil unter `%APPDATA%\7evenMIX`. Deine Audiodateien selbst bleiben an ihrem ursprünglichen Ort.

**Ein Track lässt sich nicht mehr abspielen.**
Vermutlich wurde die Datei verschoben oder umbenannt. Füge den Track einfach erneut hinzu.

**Beim ersten Abspielen dauert es einen Moment.**
Mit Keylock rechnet 7evenMIX die Tracks vorab im neuen Tempo. Das passiert im Hintergrund und dauert meist nur ein bis zwei Sekunden.

**Das Tempo wurde doppelt oder halb so schnell erkannt.**
Prüfe den BPM-Bereich oben in der Bibliothek oder korrigiere den Track in den Details mit **÷2** bzw. **×2**.

**Funktioniert 7evenMIX auch mit langsameren Genres?**
Ja. Stelle in der Bibliothek einen passenden BPM-Bereich ein (z. B. 70–140 für House oder Hip-Hop) und analysiere die Tracks neu.

**Gibt es eine Mac- oder Linux-Version?**
Derzeit nicht – 7evenMIX ist eine Windows-Anwendung.

---

## Für Entwickler: selbst bauen

Voraussetzung: [Node.js](https://nodejs.org) 20 oder neuer.

```bash
npm install
npm start          # App im Entwicklungsmodus starten
npm test           # Analyse-Tests
npm run dist       # Installer und portable EXE unter dist/
```

Jeder Push auf `main`, der Programmcode ändert, baut über GitHub Actions automatisch eine neue Version und veröffentlicht sie unter Releases.

| Pfad | Inhalt |
| --- | --- |
| `src/main.js` | Hauptprozess: Fenster, Dateizugriff, Speichern-Dialoge |
| `src/preload.js` | Schmale, abgesicherte Brücke zwischen Oberfläche und Windows |
| `src/ui/index.src.html` | Oberfläche, Mix-Engine, Wiedergabe und Export |
| `src/ui/analysis.js` | Analyse und Time-Stretching (läuft in einem eigenen Worker-Thread) |
| `scripts/build-ui.js` | Setzt die Oberfläche nach `src/app/` zusammen |
| `test/` | Automatische Tests der Analyse |
| `assets/` | Icon, Schriftzug, Schriften |
| `build/` | Programm-Icon für Windows |
| `docs/` | Bilder für diese Seite |

Technik: Electron, Web Audio API (Offline-Rendering), Web Worker, IndexedDB.

---

## Lizenz

© 2026 digital7even. Alle Rechte vorbehalten.

Verwendete Komponenten:
- [Electron](https://www.electronjs.org) – MIT-Lizenz
- [Poppins](https://github.com/itfoundry/Poppins) – SIL Open Font License 1.1 (`assets/fonts/OFL.txt`)
- [lamejs](https://github.com/zhuker/lamejs) (MP3-Encoder) – LGPL 3.0, als eigenständige Datei eingebunden
