alter table public.user_progress add column if not exists flamme jsonb not null default '{}'::jsonb;
