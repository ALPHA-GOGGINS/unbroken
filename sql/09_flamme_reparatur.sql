alter table public.user_progress add column if not exists flamme jsonb not null default '{}'::jsonb;
update public.user_progress set flamme = flamme || jsonb_build_object('tage', (select jsonb_agg(d order by d) from (select distinct jsonb_array_elements_text(coalesce(flamme->'tage', '[]'::jsonb) || '["2026-12-14"]'::jsonb) as d) x)) where user_id in (select id from public.profiles where is_admin);
select flamme->'tage' as flammen_tage from public.user_progress where user_id in (select id from public.profiles where is_admin);
