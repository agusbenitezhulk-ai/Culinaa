-- Comunidad de Culina: tablas y reglas de seguridad.
-- Pegar completo en Supabase > SQL Editor y tocar "Run" (una sola vez).
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80)
);

create table public.channels (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '' check (char_length(description) <= 600),
  category text not null check (char_length(category) <= 40),
  member_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.channel_members (
  channel_id uuid not null references public.channels(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  primary key (channel_id, user_id)
);

-- Recetas, preguntas y lecciones de cada canal
create table public.channel_posts (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels(id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('recipe', 'question', 'lesson')),
  content jsonb not null check (
    jsonb_typeof(content) = 'object' and octet_length(content::text) <= 30000
  ),
  created_at timestamptz not null default now()
);
create index channel_posts_channel_idx on public.channel_posts (channel_id, created_at desc);

-- Crea el perfil al registrarse
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Cocinero'), 80)
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mantiene el contador de miembros
create function public.update_member_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.channels set member_count = member_count + 1 where id = new.channel_id;
  else
    update public.channels set member_count = member_count - 1 where id = old.channel_id;
  end if;
  return null;
end;
$$;
create trigger on_member_change after insert or delete on public.channel_members
  for each row execute function public.update_member_count();

alter table public.profiles enable row level security;
alter table public.channels enable row level security;
alter table public.channel_members enable row level security;
alter table public.channel_posts enable row level security;

-- Permisos mínimos
revoke all on public.profiles, public.channels, public.channel_members, public.channel_posts
  from anon, authenticated;
grant select on public.profiles, public.channels, public.channel_posts to anon, authenticated;
grant update (display_name) on public.profiles to authenticated;
grant insert (name, description, category), update (name, description, category), delete
  on public.channels to authenticated;
grant select, insert (channel_id), delete on public.channel_members to authenticated;
grant insert (channel_id, kind, content), delete on public.channel_posts to authenticated;

-- Todos pueden leer; cada persona solo escribe y borra lo suyo
create policy "leer perfiles" on public.profiles for select using (true);
create policy "editar mi perfil" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "leer canales" on public.channels for select using (true);
create policy "crear canal" on public.channels for insert to authenticated
  with check (author_id = auth.uid());
create policy "editar mi canal" on public.channels for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "borrar mi canal" on public.channels for delete to authenticated
  using (author_id = auth.uid());

create policy "ver mis canales" on public.channel_members for select to authenticated
  using (user_id = auth.uid());
create policy "unirme" on public.channel_members for insert to authenticated
  with check (user_id = auth.uid());
create policy "salir" on public.channel_members for delete to authenticated
  using (user_id = auth.uid());

create policy "leer publicaciones" on public.channel_posts for select using (true);
create policy "publicar" on public.channel_posts for insert to authenticated
  with check (author_id = auth.uid());
create policy "borrar lo mio" on public.channel_posts for delete to authenticated
  using (author_id = auth.uid());

commit;
