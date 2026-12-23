-- UNBROKEN: Kalorienrechner-Eingaben pro Konto in Supabase statt nur im Browser.
-- Im Supabase SQL-Editor ausführen. Idempotent. Ändert keine vorhandenen Daten.
-- Ohne diese Spalte läuft die App trotzdem: die Eingaben bleiben dann nur im Browser des Kontos.
-- Zugriff regelt die bestehende Regel "eigene Zeilen" auf user_progress (sql/04_mental_engine.sql).
alter table public.user_progress add column if not exists kalorien jsonb;
notify pgrst, 'reload schema';
