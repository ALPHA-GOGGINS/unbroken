# Inhalte

`v4/` ist das aktuelle Content-Paket (DE/EN), unverändert wie geliefert. Einstieg: `v4/00_START_HIER.md`.

Nach jeder Änderung an `v4/`:

```
node scripts/build-content.mjs
```

Das erzeugt `sql/03_import_content_v4.sql` (im Supabase SQL-Editor ausführen) und `src/previewData.js` (echte Inhalte für die Handy-Vorschau).
