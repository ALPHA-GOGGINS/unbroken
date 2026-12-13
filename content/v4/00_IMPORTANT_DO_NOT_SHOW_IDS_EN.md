# IMPORTANT: IDs are internal data – never show them in the UI

Every exercise, training day, rule and text snippet has a short ID such as `P6`, `HPUSH`, `U1`, `R07`, `DH01` or `M05`.

**These IDs are data fields for the implementation only.** They exist in the JSON so code can reference them. They are meaningless to a user – "P6" tells nobody anything.

| Never display | Display instead |
|---|---|
| `uebung_id: "P6"` | `anzeige.uebung.en` → "Shoulder Press Machine" |
| `slot: "HPUSH"` | `anzeige.slot.en` → "Horizontal Press" |
| `vorlage: "U1"` | `trainingstage.U1.anzeige.en` → "Upper Body A" |
| `rolle: "acc"` | `anzeige.rolle.en` → "Accessory" |
| `plan_id` | `anzeige.titel.en` |
| `typ: "ruhe"` | `anzeige_typ.en` → "Rest day" |
| rule/snippet/module IDs | only the associated text |

Every display field is an object with exactly two keys, `de` and `en`. Ready-made strings (`anzeige.saetze_wdh`, `anzeige.stufe`, `pause.anzeige`, `anzeige.muskeln`) exist so the UI does not have to assemble anything.

IDs may be visible in a debug or admin area that only you can reach – not in the user view, not in the PDF export, not in error messages the user sees.
