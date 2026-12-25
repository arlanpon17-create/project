alter table public.player_cloud_state
  add column if not exists app_design jsonb not null default '{}'::jsonb,
  add column if not exists chess_design jsonb not null default '{}'::jsonb,
  add column if not exists chess_lesson_ids text[] not null default '{}'::text[];

create table if not exists public.account_devices (
  user_id uuid not null references auth.users (id) on delete cascade,
  device_id text not null check (char_length(device_id) between 20 and 80),
  device_name text not null check (char_length(device_name) between 2 and 80),
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (user_id, device_id)
);

alter table public.account_devices enable row level security;
create policy "users view their own devices" on public.account_devices
  for select using (auth.uid() = user_id);
create policy "users register their own device" on public.account_devices
  for insert with check (auth.uid() = user_id);
create policy "users update their own device" on public.account_devices
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users remove their own device" on public.account_devices
  for delete using (auth.uid() = user_id);

create table if not exists public.device_pairing_requests (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  code_hash text not null unique,
  status text not null default 'waiting' check (status in ('waiting', 'requested', 'approved', 'consumed', 'cancelled')),
  token_hash text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '5 minutes')
);

alter table public.device_pairing_requests enable row level security;
