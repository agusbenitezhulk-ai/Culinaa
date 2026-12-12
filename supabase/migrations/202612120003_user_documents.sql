-- Datos personales de Culina: un documento versionado por cada estado.
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (key in (
    'progress', 'academy', 'gym', 'games', 'kitchen', 'pedagogical', 'journal',
    'guide', 'theme', 'narration', 'dish_of_day', 'shopping', 'audio_progress'
  )),
  data jsonb not null check (
    jsonb_typeof(data) in ('object', 'array') and pg_column_size(data) <= 524288
  ),
  schema_version integer not null check (schema_version >= 1),
  revision bigint not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_data enable row level security;

drop policy if exists "Read own documents" on public.user_data;
create policy "Read own documents" on public.user_data
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Insert own documents" on public.user_data;
create policy "Insert own documents" on public.user_data
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Update own documents" on public.user_data;
create policy "Update own documents" on public.user_data
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.user_data from anon, authenticated;
grant select, insert, update on public.user_data to authenticated;

revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

-- Cada escritura debe partir de la última versión: un dispositivo atrasado no
-- puede pisar a otro.
create or replace function public.check_user_data_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.revision <> old.revision + 1 then
    raise exception 'La revisión debe avanzar de a uno';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_data_check_revision on public.user_data;
create trigger user_data_check_revision
  before update on public.user_data
  for each row execute procedure public.check_user_data_revision();

-- Cuentas creadas antes de aplicar la primera migración.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;
