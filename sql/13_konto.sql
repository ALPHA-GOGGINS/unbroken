-- UNBROKEN: Konto (Name, Motto, Profilbild) in Mein Bereich.
-- Im Supabase SQL-Editor ausführen. Idempotent.
-- Ohne diese Spalte läuft die App trotzdem: Name, Motto und Bild bleiben dann nur auf dem Gerät gespeichert.
-- Das Bild wird im Browser auf 320 × 320 Pixel zugeschnitten und als kleines JPEG (ca. 20–40 KB) gespeichert.
alter table public.user_progress add column if not exists konto jsonb;
notify pgrst, 'reload schema';
