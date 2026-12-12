-- Migra el respaldo anterior (un JSON con claves culina_*) al formato
-- versionado por documento. No sobrescribe documentos nuevos si ya existen.
-- La tabla user_app_state se conserva como respaldo durante esta transición.

create or replace function public.culina_try_parse_jsonb(input text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
  return input::jsonb;
exception when others then
  return null;
end;
$$;

insert into public.user_data (user_id, key, data, schema_version, revision)
select
  old.user_id,
  mapped.document_key,
  parsed.data,
  1,
  1
from public.user_app_state as old
cross join lateral (
  values
    ('culina_user_progress_v1', 'progress'),
    ('culina_academy_state_v1', 'academy'),
    ('culina_gym_progress_v1', 'gym'),
    ('culina_games_progress_v1', 'games'),
    ('culina_kitchen_3d_v1', 'kitchen'),
    ('culina_pedagogical_memory_v1', 'pedagogical'),
    ('culina_cooking_journal_v1', 'journal'),
    ('culina_guide_memory_v1', 'guide'),
    ('culina_theme_prefs_v1', 'theme'),
    ('culina_tts_prefs_v1', 'narration'),
    ('culina_dish_of_day_v1', 'dish_of_day'),
    ('culina_shopping_list_v1', 'shopping'),
    ('culina_audio_progress_v1', 'audio_progress')
) as mapped(old_key, document_key)
cross join lateral (
  select public.culina_try_parse_jsonb(old.state ->> mapped.old_key) as data
) as parsed
where old.state ? mapped.old_key
  and jsonb_typeof(parsed.data) in ('object', 'array')
on conflict (user_id, key) do nothing;

drop function public.culina_try_parse_jsonb(text);

-- No borrar user_app_state todavía: se mantiene como respaldo de transición.
