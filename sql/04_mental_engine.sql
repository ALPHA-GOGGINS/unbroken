-- UNBROKEN: Logging, Regel-Engine und Mitteilungen fuer "Mein Bereich".
-- Einmal komplett im Supabase SQL-Editor ausfuehren. Mehrfaches Ausfuehren schadet nicht.

-- 1) Fortschritt je Nutzer: Startdatum, Planwahl, Module, Regel-Protokoll, Mail-Einstellung
create table if not exists public.user_progress (
  user_id               uuid primary key references auth.users(id) on delete cascade,
  start_datum           date not null default current_date,
  plan_wahl             jsonb,
  module_freigeschaltet jsonb not null default '{}'::jsonb,
  module_gelesen        jsonb not null default '{}'::jsonb,
  mental_erledigt       jsonb not null default '[]'::jsonb,
  regel_log             jsonb not null default '{}'::jsonb,
  letzter_lauf          date,
  sprache               text not null default 'de',
  mail_woechentlich     boolean not null default false,
  mail_log              jsonb not null default '{}'::jsonb,
  letzte_oeffnung       timestamptz,
  updated_at            timestamptz not null default now()
);

-- Falls die Tabelle aus einem frueheren Lauf schon existiert
alter table public.user_progress add column if not exists sprache text not null default 'de';

-- 2) Eine Zeile je Trainingseinheit und Tag
create table if not exists public.training_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  datum           date not null,
  plan_id         text,
  vorlage         text not null,
  abgeschlossen   boolean not null default false,
  saetze_geplant  int,
  saetze_erledigt int,
  uebungen        jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (user_id, datum, vorlage)
);
create index if not exists training_sessions_user_datum on public.training_sessions (user_id, datum desc);

-- 3) Mitteilungen (In-App-Postfach)
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  art        text not null,
  titel      jsonb not null,
  text       jsonb not null,
  modul_id   text,
  regel_id   text,
  created_at timestamptz not null default now(),
  gelesen_at timestamptz
);
create index if not exists notifications_user_created on public.notifications (user_id, created_at desc);

-- 4) Zugriff: jede Person sieht und aendert nur ihre eigenen Zeilen
alter table public.user_progress     enable row level security;
alter table public.training_sessions enable row level security;
alter table public.notifications     enable row level security;

drop policy if exists "eigene Zeilen" on public.user_progress;
create policy "eigene Zeilen" on public.user_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "eigene Zeilen" on public.training_sessions;
create policy "eigene Zeilen" on public.training_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "eigene Zeilen" on public.notifications;
create policy "eigene Zeilen" on public.notifications
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Kontrolle: sollte 3 Zeilen liefern
select table_name from information_schema.tables
where table_schema = 'public' and table_name in ('user_progress', 'training_sessions', 'notifications');
