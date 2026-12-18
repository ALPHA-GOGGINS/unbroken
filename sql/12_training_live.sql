-- UNBROKEN: Training live (Start- und Endzeit je Einheit, für Dauer und Zusammenfassung).
-- Im Supabase SQL-Editor ausführen. Idempotent.
-- Ohne diese Spalten läuft die App trotzdem: Start und Ende bleiben dann nur auf dem Gerät gespeichert.
alter table public.training_sessions add column if not exists gestartet timestamptz;
alter table public.training_sessions add column if not exists beendet timestamptz;
notify pgrst, 'reload schema';
