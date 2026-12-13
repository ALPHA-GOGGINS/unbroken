# Inhalte

`v4/` ist das aktuelle Content-Paket (DE/EN), unverändert wie geliefert. Einstieg: `v4/00_START_HIER.md`.

Nach jeder Änderung an `v4/`:

```
node scripts/build-content.mjs
```

Das erzeugt `sql/03_import_content_v4.sql` (im Supabase SQL-Editor ausführen) und `src/previewData.js` (echte Inhalte für die Handy-Vorschau).

## Regel-Engine und Mental-Module

- `src/engine/` wertet `regeln.json` datengetrieben aus (Kennzahlen in `metrics.js`, Bedingungen in `rules.js`).
- Freischaltung (`mental.js`): Schmerz-Modul immer offen, Startset ab Tag 1, Rest alle 3 Tage (alle 15 bis Tag 37). Regeln mit `mental_modul` schalten früher frei (ab Tier 2).
- Hinweistexte aus `textbausteine.json` nur ab Tier 3 und nur für Regeln, deren Text keine Planänderung behauptet (`effects.js`). Höchstens ein Hinweis pro Lauf.
- Daten: `sql/04_mental_engine.sql` (user_progress, training_sessions, notifications).
- Mails: `api/notify-cron.js` (täglich per Vercel Cron, montags Wochenmail, Erinnerung nach 5 Tagen), `api/unsubscribe.js`. Braucht `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`.
