## Neu in dieser Version

- **Keine Lücken mehr beim Abspielen:** Startete die Wiedergabe kurz vor einem Übergang, konnte der nächste Track zu spät einsetzen, weil seine Tempo- und Keylock-Berechnung noch nicht fertig war. Jetzt wird alles, was in den nächsten 30 Sekunden einsetzt, vor dem Start fertig berechnet.
- **Schnellere Vorbereitung:** Auf Computern mit vier oder mehr Threads werden zwei Tracks gleichzeitig berechnet.
- **Weniger Arbeitsspeicher beim Abspielen:** 7evenMIX hält weniger Audiodaten gleichzeitig im Speicher. Das hilft vor allem bei langen Sets und Computern mit wenig Arbeitsspeicher.
- **Aussetzer im Fehlerbericht:** Stockt die Wiedergabe oder setzt ein Track zu spät ein, steht das jetzt mit Uhrzeit und Ursache im Protokoll und damit im Fehlerbericht.

## New in this version

- **No more gaps during playback:** If playback started shortly before a transition, the next track could come in late because its tempo and keylock calculation wasn't finished yet. Everything that starts within the next 30 seconds is now calculated before playback begins.
- **Faster preparation:** On computers with four or more threads, two tracks are calculated at the same time.
- **Less memory during playback:** 7evenMIX keeps less audio data in memory at once. This helps especially with long sets and computers with little memory.
- **Dropouts in the error report:** If playback stutters or a track comes in late, this is now logged with time and cause and therefore appears in the error report.
