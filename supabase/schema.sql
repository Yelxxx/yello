-- ============================================================================
-- Yello! — Supabase PostgreSQL Schema & Row-Level Security
-- Run this inside the Supabase SQL Editor once your project is created.
-- ============================================================================

-- 1. Profiles table (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default 'Partner',
  push_token text,
  web_push_subscription jsonb,
  battery_level integer,
  is_charging boolean default false,
  timezone text,
  last_seen_at timestamptz default now(),
  spotify_track text,
  spotify_artist text,
  spotify_album_art text,
  spotify_is_playing boolean default false,
  spotify_updated_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2. Couples table (1-to-1 private board with 6-char invite code)
create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  partner_a uuid not null references public.profiles (id) on delete cascade,
  partner_b uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Board items (doodles, sticky notes, polaroids, 30s voice messages)
create table if not exists public.board_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null,
  type text not null check (type in ('doodle', 'note', 'polaroid', 'voice')),
  note_text text,
  paper_color text default '#FFF7CC',
  strokes_json jsonb,
  media_url text,
  caption text,
  duration_seconds integer,
  pinned_to_widget boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_board_items_couple_created
  on public.board_items (couple_id, created_at desc);

-- 4. Enable Row-Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.board_items enable row level security;

-- Helper: check if current user belongs to a couple
create or replace function public.is_couple_member(target_couple_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.couples c
    where c.id = target_couple_id
      and (c.partner_a = auth.uid() or c.partner_b = auth.uid())
  );
$$;

-- Profiles policies
create policy "Users can view own and partner profile"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.couples c
      where (c.partner_a = auth.uid() and c.partner_b = profiles.id)
         or (c.partner_b = auth.uid() and c.partner_a = profiles.id)
    )
  );

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid());

-- Couples policies
create policy "Members can view their couple"
  on public.couples for select
  using (partner_a = auth.uid() or partner_b = auth.uid());

create policy "Authenticated users can create a couple"
  on public.couples for insert
  with check (partner_a = auth.uid());

create policy "Partner B can join an unpaired couple via invite code"
  on public.couples for update
  using (partner_b is null or partner_a = auth.uid() or partner_b = auth.uid());

-- Atomic RPC so Partner B can join by invite code without exposing all couples
create or replace function public.join_couple_by_code(code text)
returns table (
  couple_id uuid,
  invite_code text,
  partner_nickname text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_couple public.couples%rowtype;
  v_partner_name text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_couple
  from public.couples c
  where upper(c.invite_code) = upper(trim(code))
  limit 1;

  if not found then
    raise exception 'Invite code not found';
  end if;

  if v_couple.partner_a <> auth.uid() and v_couple.partner_b is not null and v_couple.partner_b <> auth.uid() then
    raise exception 'This board is already paired';
  end if;

  if v_couple.partner_a <> auth.uid() and v_couple.partner_b is null then
    update public.couples
    set partner_b = auth.uid()
    where id = v_couple.id;
  end if;

  select p.nickname into v_partner_name
  from public.profiles p
  where p.id = case
    when v_couple.partner_a = auth.uid() then v_couple.partner_b
    else v_couple.partner_a
  end;

  return query select v_couple.id, v_couple.invite_code, v_partner_name;
end;
$$;

-- Board items policies
create policy "Couple members can read board items"
  on public.board_items for select
  using (public.is_couple_member(couple_id));

create policy "Couple members can insert board items"
  on public.board_items for insert
  with check (
    public.is_couple_member(couple_id)
    and author_id = auth.uid()
  );

create policy "Authors can delete their board items"
  on public.board_items for delete
  using (author_id = auth.uid());

create policy "Couple members can update widget pin status"
  on public.board_items for update
  using (public.is_couple_member(couple_id));

-- 5. Enable Realtime for board_items
alter publication supabase_realtime add table public.board_items;

-- 6. Storage bucket for polaroids and 30s voice messages
insert into storage.buckets (id, name, public)
values ('yello-media', 'yello-media', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload media"
  on storage.objects for insert
  with check (bucket_id = 'yello-media' and auth.role() = 'authenticated');

create policy "Anyone with link can view yello media"
  on storage.objects for select
  using (bucket_id = 'yello-media');
