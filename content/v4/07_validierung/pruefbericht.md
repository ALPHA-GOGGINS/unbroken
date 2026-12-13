# Prüfbericht – unbroken Content v4

Automatisch erzeugt beim Bauen des Pakets. 27 Prüfungen.

| Prüfung | Ergebnis | Details |
|---|---|---|
| Alle JSON-Dateien parsebar | bestanden | 43 Dateien |
| Jedes Anzeigefeld hat DE und EN | bestanden | alle vollständig |
| 30 Trainingspläne vorhanden | bestanden | 30 gefunden |
| Pläne strukturell vollständig | bestanden | kein leerer Tag, keine doppelte Übung, alle Sequenzen auflösbar |
| Einheitendauer plausibel (25–90 Min) | bestanden | 40–65 Min |
| Keine internen IDs in Anzeigetexten | bestanden | alle nutzerseitigen Texte frei von IDs |
| Alle Übungen mit EN-Name und EN-Hinweis | bestanden | 146 Übungen, fehlend: keine |
| Alle in Plänen benutzten Übungen stehen in der Datenbank | bestanden | 121 benutzt, 146 in DB |
| Nicht genutzte Übungen in der Datenbank | Hinweis | 25 Reserve-Übungen (Rotation/andere Ausstattung): A7, B2, BW09, BW17, BW30, BW33, BW39, BW42, BW45, BW46, BW79, C2 |
| 15 Mental-Module | bestanden | 15 |
| Alle Module 300–500 Wörter (DE und EN) | bestanden | [] |
| Alle Moduldateien DE und EN vorhanden | bestanden | [] |
| 28 Regeln | bestanden | 28 |
| Alle Referenzen der Regeln auflösbar | bestanden | Bausteine und Module existieren |
| Regeln mit Nutzer-Nachricht sind zweisprachig | bestanden | 3 Regeln mit Nachricht |
| 28 Textbausteine | bestanden | 28 |
| Vier Kategorien zu je 7 | bestanden | {'durchhaenger': 7, 'streak_meilenstein': 7, 'comeback': 7, 'stagnation': 7} |
| Platzhalter in DE und EN identisch und deklariert | bestanden | geprüft |
| Challenge hat 40 Tage | bestanden | 40 |
| 40 unterschiedliche Mental-Aufgaben (DE und EN) | bestanden | geprüft |
| Alle Mental-Aufgaben Pflicht | bestanden |  |
| Meilensteine an Tag 10/20/30/40 | bestanden | [10, 20, 30, 40] |
| Hardcore-Modus beschrieben | bestanden | Standard soft, Option hardcore |
| Challenge-Tagesvorlagen existieren im 4-Tage-Plan | bestanden | ['L1', 'L2', 'U1', 'U2'] |
| Wochenvolumen großer Muskelgruppen im Zielkorridor (5–22 Sätze) | bestanden | alle 10 Plan-Varianten im Rahmen |
| Keine leeren Dateien | bestanden | [] |
| Pflichtdateien vorhanden | bestanden | [] |

## Zusammenfassung

- Fehler: 0
- Hinweise: 1

### Hinweise

- Nicht genutzte Übungen in der Datenbank – 25 Reserve-Übungen (Rotation/andere Ausstattung): A7, B2, BW09, BW17, BW30, BW33, BW39, BW42, BW45, BW46, BW79, C2

## Was nicht automatisch geprüft werden kann

- Ob die Übungsauswahl für eine konkrete Person sinnvoll ist (braucht einen Trainer oder Praxistest).
- Ob die englischen Texte sich für Muttersprachler natürlich lesen.
- Ob die Studienangaben in `01_wissenschaft/quellen.json` vollständig korrekt zitiert sind: drei Kernquellen wurden gegen PubMed geprüft (PMID im Eintrag), die übrigen nicht.
