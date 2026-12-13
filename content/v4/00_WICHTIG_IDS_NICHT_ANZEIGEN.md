# WICHTIG: IDs sind interne Daten – niemals im UI anzeigen

Jede Übung, jeder Trainingstag, jede Regel und jeder Textbaustein hat eine kurze ID wie `P6`, `HPUSH`, `U1`, `R07`, `DH01` oder `M05`.

**Diese IDs sind ausschließlich Datenfelder für die Programmierung.** Sie stehen in den JSON-Dateien, damit Code auf sie verweisen kann. Für einen Nutzer sind sie bedeutungslos – „P6" sagt niemandem etwas.

## Regel

| Nie anzeigen | Stattdessen anzeigen |
|---|---|
| `uebung_id: "P6"` | `anzeige.uebung.de` → „Schulterdrück-Maschine" |
| `slot: "HPUSH"` | `anzeige.slot.de` → „Horizontales Drücken" |
| `vorlage: "U1"` | `trainingstage.U1.anzeige.de` → „Oberkörper A" |
| `rolle: "acc"` | `anzeige.rolle.de` → „Zusatzübung" |
| `plan_id: "gym_anfaenger_4tage"` | `anzeige.titel.de` → „Gym · Anfänger · 4 Tage/Woche" |
| `typ: "ruhe"` | `anzeige_typ.de` → „Ruhetag" |
| `benoetigt: ["kurzhanteln"]` | `benoetigt[].anzeige.de` → „Kurzhanteln" |
| Regel-ID `R07`, Baustein-ID `DH01`, Modul-ID `M05` | nur der zugehörige Text |

## Aufbau der Anzeige-Felder

Jedes Anzeige-Feld ist ein Objekt mit genau zwei Schlüsseln:

```json
"anzeige": { "uebung": { "de": "Bankdrücken (Langhantel)", "en": "Barbell Bench Press" } }
```

Die App wählt `de` oder `en` nach der Spracheinstellung (die Website hat bereits einen DE/EN-Umschalter).

## Fertige Anzeige-Strings

Damit im UI nichts zusammengebaut werden muss, liegen häufige Kombinationen schon fertig vor:

- `anzeige.saetze_wdh` → „3 × 8-10" bzw. „3 × 20-40 Sek" bzw. „3 × 10 je Seite"
- `anzeige.stufe` → „Stufe 2 von 5" (nur bei Körpergewichtsübungen mit Progressionskette)
- `pause.anzeige` → „90–120 Sek"
- `anzeige.muskeln` → „Brust (mit Trizeps, vordere Schulter)"

## Einzige Ausnahme

IDs dürfen in einem Debug- oder Admin-Bereich sichtbar sein, der nur für euch zugänglich ist – nicht in der Nutzeransicht, nicht im PDF-Export, nicht in Fehlermeldungen, die der Nutzer sieht.
