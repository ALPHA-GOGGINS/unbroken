# unbroken – Content Package v4

**Date:** 13 Dec 2026 · **Audience:** 16+ · **Languages:** German and English · **Replaces:** v1, v2, v3 entirely

All content for tiers 1–3, bilingual, with ready-made display texts. Every file was checked automatically; the report is in `07_validierung/pruefbericht.md` (27 checks, 0 errors).

---

## Read this first

**`00_IMPORTANT_DO_NOT_SHOW_IDS_EN.md`** – IDs such as `P6`, `HPUSH`, `U1`, `R07` are internal data fields. The UI always uses the `anzeige` field, never the ID.

---

## Folders

| Folder | Content |
|---|---|
| `01_wissenschaft/` | Rationale for every training decision (DE + EN), volume check as table and JSON, source list with PubMed IDs |
| `02_trainingsplaene/daten/` | Exercise database (146 exercises), slots, splits, level parameters, equipment profiles – all bilingual |
| `02_trainingsplaene/fertige_plaene/` | **30 finished plans as JSON**: 3 profiles × 2 levels × 5 day variants |
| `02_trainingsplaene/uebersicht_lesbar/` | The same plans as Markdown, once in German and once in English – template for the PDF export |
| `02_trainingsplaene/challenge_40_tage/` | 40-day challenge with 40 mental tasks and milestones |
| `03_mental_module/` | 14 texts of 300–500 words, in German and English, individually as .md and collected as JSON |
| `04_regeln/` | 28 if-then rules, machine-readable and as a table, plus the data model for logging |
| `05_textbausteine/` | 28 snippets in 4 categories, 2 tones × 2 languages = 112 texts |
| `06_ui_texte/` | Tone variants and all recurring interface terms including disclaimer texts |
| `07_validierung/` | Validation report (in German) |

---

## Language switching

Every user-facing text field is an object with exactly two keys:

```json
{ "de": "Bankdrücken (Langhantel)", "en": "Barbell Bench Press" }
```

The website already has a DE/EN switch – the same setting picks the key here. No file exists in only one language.

---

## Integration order

**1. Show the plan.** Onboarding gives `level` (anfaenger/fortgeschritten), `tage_pro_woche` (3–7), `equipment` (gym/homegym/bodyweight):

```
load 02_trainingsplaene/fertige_plaene/{equipment}/{level}_{days}tage.json
→ wochenmuster[]     for the weekly view
→ sequenz[]          for the calendar and day unlocking
→ trainingstage[vorlage].uebungen[]   for the session
```

Nothing more is needed for a first working version.

**2. Day-by-day unlocking** via `sequenz`; rules in `04_regeln/benoetigte_tracking_daten.md`.

**3. Logging** – data model in the same file.

**4. Rules, snippets, tone** (`04_`, `05_`, `06_`).

**5. Mental modules and challenge** (`03_`, `02_.../challenge_40_tage/`).

**6. Later: equipment resolver** via `daten/slots.json`, so users without a pull-up bar or bench also get clean plans:

```
for each slot of the day:
    candidates = slot.profile[equipment].alt             (only if variante == "alt")
              +  slot.profile[equipment].fortgeschritten (only if level == fortgeschritten and rolle == main)
              +  slot.profile[equipment].standard
              +  slot.profile.bodyweight.standard         (final fallback)
    take the first candidate whose "benoetigt" is fully contained in the user's equipment
```

---

## Fields of an exercise in a plan

| Field | Purpose | Display? |
|---|---|---|
| `uebung_id`, `slot`, `rolle` | internal references | no |
| `anzeige.uebung` | exercise name | yes |
| `anzeige.slot` | movement pattern, e.g. "Horizontal Press" | optional |
| `anzeige.rolle` | "Main lift" / "Accessory" | optional |
| `anzeige.muskeln` | "Chest (plus triceps, front delts)" | optional |
| `anzeige.saetze_wdh` | ready-made string "3 × 8-10" | yes |
| `anzeige.stufe` | "Stage 2 of 5" (bodyweight only) | yes |
| `saetze`, `wdh`, `einheit`, `pro_seite` | raw values for logging | no |
| `pause.anzeige` / `pause.sekunden` | rest text / timer | yes / internal |
| `hinweis` | technique cue | yes |
| `technik` | extra instruction, e.g. tempo 3-1-1 | yes, when not null |
| `benoetigt[].anzeige` | required equipment | optional |
| `stufen[]`, `start_stufe` | bodyweight progression chain | in the detail view |

---

## Profile fields still to be created

`zeitbudget_min` · `ton` (standard/knallhart) · `sprache` (de/en) · `mental_modul` (on/off) · `challenge_hardcore` (on/off) · `equipment_checkliste[]` (for step 6) · per exercise `ist_max_gewicht` (for rule R12)

---

## Short version to pass on

> Content package v4 is finished and validated: 30 training plans (gym / home gym / bodyweight × beginner / intermediate × 3–7 days), a 40-day challenge, 15 mental texts, 28 if-then rules, 28 text snippets, UI texts and disclaimers – all in German and English. Internal IDs are never displayed; every text field has `de` and `en`. Start with `02_trainingsplaene/fertige_plaene/{equipment}/{level}_{days}tage.json` and the `sequenz` field.
