-- Ask v1 migration
-- Run this in the Supabase SQL Editor. It is safe to re-run: every
-- CREATE POLICY is preceded by a DROP POLICY IF EXISTS, and every
-- table/index uses IF NOT EXISTS.

create extension if not exists pgcrypto;

-- Profiles: one row per signed-in user, keyed to Supabase Auth.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now()
);

-- Messages: anonymous, so there is no sender column on purpose.
-- The sender is never stored. Only the owner reads them.
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) >= 1 and char_length(body) <= 500),
  is_read boolean not null default false,
  reply text check (reply is null or char_length(reply) <= 500),
  created_at timestamptz not null default now()
);

-- Indexes on the columns the app searches by.
create index if not exists profiles_username_idx on public.profiles (username);
create index if not exists messages_profile_created_idx
  on public.messages (profile_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.messages enable row level security;

-- Profiles: anyone can read a profile by username (public link pages need it).
drop policy if exists "profiles_read_public" on public.profiles;
create policy "profiles_read_public"
  on public.profiles for select
  using (true);

-- Profiles: a signed-in user can create only their own profile row.
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Profiles: a signed-in user can change only their own username.
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Messages: anyone can send a message, no login needed to send.
-- The body length is enforced by the table check above.
drop policy if exists "messages_insert_public" on public.messages;
create policy "messages_insert_public"
  on public.messages for insert
  with check (true);

-- Messages: only the owner can read their own messages.
drop policy if exists "messages_select_own" on public.messages;
create policy "messages_select_own"
  on public.messages for select
  using (auth.uid() = profile_id);

-- Messages: only the owner can mark their own messages read.
drop policy if exists "messages_update_own" on public.messages;
create policy "messages_update_own"
  on public.messages for update
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- Messages: only the owner can delete their own messages.
drop policy if exists "messages_delete_own" on public.messages;
create policy "messages_delete_own"
  on public.messages for delete
  using (auth.uid() = profile_id);
