# unbroken – Übungsbibliothek v1.1

**Stand:** 14.12.2026 · **426 Übungen** · Deutsch und Englisch · 19 automatische Prüfungen, 0 Fehler

Obermenge der Übungsdatenbank aus Content-Paket v4: **alle 146 bisherigen IDs sind unverändert enthalten**, 280 Übungen sind neu. Die fertigen Trainingspläne funktionieren dadurch ohne Änderung weiter.

---

## Zuerst: IDs sind interne Daten

`P6`, `BW31`, `CH14`, `HPUSH`, `quadrizeps`, `level: 2` — das sind Datenfelder für die Programmierung. **Im UI wird nie eine ID angezeigt**, sondern immer das zugehörige Feld mit `anzeige` im Namen:

| Nie anzeigen | Stattdessen |
|---|---|
| `uebung_id: "CH14"` | `anzeige.de` → „Negativ-Flys (Kurzhantel)" |
| `muster: "HPUSH"` | `muster_anzeige.de` → „Horizontales Drücken" |
| `muskelgruppe: "quadrizeps"` | `muskelgruppe_anzeige.de` → „Quadrizeps" |
| `level: 2` | `level_anzeige.de` → „Fortgeschritten" |
| `equipment: ["kurzhanteln"]` | `equipment_anzeige[].anzeige.de` → „Kurzhanteln" |
| `einheit: "sek"` | `einheit_anzeige.de` → „Sekunden" |
| `pro_seite: true` | eigenes Icon oder „je Seite" |

Jedes Anzeige-Feld ist ein Objekt mit genau zwei Schlüsseln, `de` und `en`.

---

## Ordner

| Pfad | Inhalt |
|---|---|
| `UEBERSICHT.md` / `OVERVIEW_EN.md` | Zahlen: Übungen je Muskelgruppe × Profil, je Bewegungsmuster, je Schwierigkeitsgrad |
| `nach_equipment/` | **Sortierung 1:** `gym.md`, `homegym.md`, `bodyweight.md` (je + `_en`), innerhalb nach Muskelgruppe |
| `nach_muskelgruppe/` | **Sortierung 2:** eine Datei je Muskelgruppe (je + `_en`), innerhalb nach Profil |
| `daten/uebungsbibliothek.json` | Die vollständige Datenbank, eine Übung = ein Objekt |
| `daten/index_nach_equipment.json` | Fertiger Index Profil → Muskelgruppe → Liste von IDs |
| `daten/index_nach_muskelgruppe.json` | Fertiger Index Muskelgruppe → Profil → Liste von IDs |
| `PRUEFBERICHT.md` | Ergebnis aller automatischen Prüfungen |

---

## Verteilung

| | Gym | Home-Gym | Nur Körpergewicht |
|---|---|---|---|
| Übungen | 335 | 426 | 163 |

Eine Übung steht in mehreren Profilen, wenn sie dort möglich ist: Liegestütze stehen in allen dreien, Bankdrücken nur im Gym. Die Profile sind nicht getrennte Listen, sondern Filter.

**Profil-Definitionen:**
- **Gym** — alles: Langhantel, Rack, Maschinen, Kabelzug, Kurzhanteln, Kettlebell, Trap-Bar, Box. **Keine Möbel und keine Haushaltsgegenstände** (Tür, Sofa, Bett, Stühle, Tisch, Bücher, Rucksack, glatter Boden); Wand, Handtuch und Stufe gelten als vorhanden
- **Home-Gym** — von „Bank und Hanteln“ bis voll ausgestattet: alle Geräte inklusive Langhantel, Rack, Maschinen + alles aus dem Körpergewicht-Profil. Die Person wählt in Mein Bereich, was sie hat; ohne Auswahl gilt die Grundausstattung (ohne Langhantel, Rack, Maschinen, Trap-Bar, Sprungbox)
- **Nur Körpergewicht** — **kein Zusatzgewicht** (kein Rucksack, keine Wasserflaschen, keine Bücher). Möbel als Hilfsmittel: stabiler Tisch, zwei Stühle, Tür, Handtuch, glatter Boden, Treppenstufe, Sofa, Bett, Wand

**v1.1 (15.12.2026):** 91 Übungen aus Gym entfernt (Möbel/Haushalt), 28 aus Körpergewicht (Zusatzgewicht). „Seitheben mit Wasserflaschen“ hatte keine Ausstattung eingetragen, jetzt Rucksack/Flaschen. „Defizit-Ausfallschritte“ jetzt auf einer Stufe statt auf Büchern. `scripts/build-content.mjs` bricht ab, wenn Bibliothek, Vorlagen oder Tausch gegen diese Regeln verstoßen. Die Übersichten `UEBERSICHT.md`/`nach_*` sind noch Stand v1.0.

**v1.3 (22.12.2026):** Haupt- und Nebenmuskeln überarbeitet (299 von 426 Übungen). Rudern mit Lat und hinterer Schulter, Klimmzüge/Latzug mit Rhomboiden und Unterarmen, einseitige Übungen mit Obliquen, einbeinige mit Abduktoren u. a. „Innenrotation mit Band“ jetzt bei den Rotatoren. Supabase: `sql/14_muskelzuordnung.sql`.

---

## Felder einer Übung

```json
{
  "uebung_id": "CH14",
  "anzeige":            { "de": "Negativ-Flys (Kurzhantel)", "en": "Decline Dumbbell Flyes" },
  "hinweis":            { "de": "Kurzer Bewegungsweg, …",     "en": "Short range of motion, …" },
  "muskelgruppe": "brust",
  "muskelgruppe_anzeige": { "de": "Brust", "en": "Chest" },
  "muskeln_primaer": ["brust"],
  "muskeln_sekundaer": [],
  "muskeln_anzeige":    { "de": "Brust", "en": "Chest" },
  "muster": "FLY",
  "muster_anzeige":     { "de": "Brust-Isolation", "en": "Chest Isolation" },
  "level": 2,
  "level_anzeige":      { "de": "Fortgeschritten", "en": "Intermediate" },
  "pro_seite": false,
  "einheit": "wdh",
  "einheit_anzeige":    { "de": "Wiederholungen", "en": "reps" },
  "equipment": ["kurzhanteln", "bank"],
  "equipment_anzeige": [ { "tag": "kurzhanteln", "anzeige": { "de": "Kurzhanteln", "en": "Dumbbells" } } ],
  "profile": ["gym", "homegym"]
}
```

---

## Wie der Code das nutzen kann

**Filter nach Ausstattung des Nutzers** (genauer als die drei Profile):

```
zeige Übung, wenn  set(uebung.equipment) ⊆ set(nutzer.vorhandenes_equipment)
```

Damit bekommt jemand mit Kurzhanteln und Bank, aber ohne Klimmzugstange, genau die passenden Übungen — nicht das ganze Home-Gym-Profil.

**Übungsbibliothek als eigene Ansicht:** nach Muskelgruppe gruppieren (`muskelgruppe`), innerhalb nach `level` sortieren, mit Filterchips für Equipment. Die beiden Index-Dateien liefern die Gruppierung fertig, ohne dass über alle 426 Einträge iteriert werden muss.

**Als Austausch-Pool bei Schmerz oder Stagnation** (Regeln R01 und R09 aus Paket v4): Übungen mit gleichem `muster` und gleicher `muskelgruppe`, die zur Ausstattung passen, sind valide Alternativen.

---

## Verhältnis zu Content-Paket v4

Die Bibliothek **ersetzt nichts** aus v4, sie erweitert:

| v4-Datei | Status |
|---|---|
| `fertige_plaene/*.json` (30 Pläne) | unverändert gültig |
| `daten/slots.json` (Resolver-Logik) | unverändert gültig |
| `daten/uebungsdatenbank.json` (146 Übungen) | bleibt, ist jetzt Teilmenge dieser Bibliothek |

Das Feld `muster` in dieser Bibliothek ist eine anatomisch saubere Einordnung. Sie ist **nicht** identisch mit der Slot-Zuordnung in `slots.json`: dort dient zum Beispiel Tisch-Rudern als Notersatz für vertikales Ziehen, hier steht es korrekt unter „Horizontales Ziehen". Für die Planerzeugung bleibt `slots.json` maßgeblich.

---

## Zwei Dinge, die du wissen solltest

**1. Vertikales Ziehen ohne Klimmzugstange bleibt die Lücke.** Im Körpergewicht-Profil gibt es genau eine echte Zugübung nach oben (Prone Pull-Downs, und die ist schwach). Ersatz sind 11 horizontale Zugübungen. Ein Türreck für 20–30 € schließt die Lücke — das steht so auch im Wissenschafts-Dokument von v4.

**2. Level-3-Übungen brauchen Bildmaterial.** 51 Übungen sind als „Sehr fortgeschritten" markiert (Pistol Squat, Nordic Curl, Handstand-Liegestütze, Archer-Varianten). Ein Technik-Hinweis in zwei Zeilen reicht dafür nicht aus. Entweder Videos ergänzen oder diese Übungen zunächst ausblenden.
