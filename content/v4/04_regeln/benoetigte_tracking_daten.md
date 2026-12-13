# Benötigte Tracking-Daten

Damit die Regeln aus `regeln.json` funktionieren, müssen folgende Daten gespeichert werden.

## Pro Einheit
```json
{
  "einheit_id": "uuid",
  "user_id": "uuid",
  "plan_id": "gym_anfaenger_4tage",
  "sequenz_tag": 11,
  "woche": 2,
  "vorlage": "U1",
  "datum": "2026-09-22",
  "abgeschlossen": true,
  "dauer_min": 54,
  "uebungen": [
    {"slot": "HPUSH", "uebung_id": "P1", "stufe": null,
     "saetze": [{"wdh": 9, "gewicht_kg": 40}, {"wdh": 8, "gewicht_kg": 40}, {"wdh": 8, "gewicht_kg": 40}],
     "feedback": "passt", "schmerz_stelle": null}
  ],
  "mental_aufgabe_erledigt": true
}
```

`feedback` je Übung: `zu_leicht` | `passt` | `zu_schwer` | `schmerz`
`schmerz_stelle` (nur bei `schmerz`): `schulter` | `ellbogen` | `handgelenk` | `unterer_ruecken` | `knie` | `huefte` | `sonstiges`

## Abgeleitete Kennzahlen (berechnen, nicht speichern)
| Metrik | Bedeutung |
|---|---|
| `tage_seit_letzter_einheit` | Kalendertage seit der letzten abgeschlossenen Einheit |
| `einheiten_verpasst_in_folge` | freigeschaltete Trainingstage, die am Kalendertag nicht erledigt wurden |
| `streak_tage` | aufeinanderfolgende Plantage ohne Ausfall (Ruhetage zählen mit) |
| `uebung.alle_saetze_oberes_ende` | alle Sätze der letzten Einheit am oberen Ende der Spanne |
| `uebung.einheiten_ohne_steigerung` | Einheiten in Folge ohne mehr Wiederholungen/Gewicht |
| `uebung.wdh_einbruch_prozent_in_folge` | Rückgang der Wiederholungen bei gleichem Gewicht |
| `uebung.ist_max_gewicht` | Nutzer hat im Profil die schwerste verfügbare Hantel markiert |
| `uebung.hat_naechste_stufe` | es gibt eine höhere Stufe im Stufen-Array |
| `wochentag_verpasst_anzahl_4wochen` | wie oft derselbe Wochentag in 4 Wochen ausgefallen ist |
| `mental_offen_in_folge` | Tage in Folge ohne erledigte Mental-Aufgabe |
| `anzahl_uebungen_stagnierend` | Übungen mit `einheiten_ohne_steigerung >= 3` |
| `woche.erledigt_anteil` | erledigte / geplante Einheiten der Woche |

## Freischaltung der Tage
- Tag N+1 wird frei, wenn Tag N abgeschlossen ist **und** mindestens ein Kalendertag vergangen ist (verhindert mehrere Einheiten am selben Tag).
- Ruhetage gelten automatisch als abgeschlossen, sobald der Kalendertag vorbei ist.
- Ein freigeschalteter Trainingstag, der am Kalendertag nicht erledigt wurde, zählt als verpasst, bleibt aber offen. Die Reihenfolge der Tagesprofile verschiebt sich, es wird nichts übersprungen.
- Ausnahme: 40-Tage-Challenge im Hardcore-Modus (siehe R26).
