create table if not exists public.player_cloud_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  progress jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  profile_image_url text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.player_cloud_state enable row level security;
create policy "users read own cloud state" on public.player_cloud_state
  for select using (auth.uid() = user_id);
create policy "users create own cloud state" on public.player_cloud_state
  for insert with check (auth.uid() = user_id);
create policy "users update own cloud state" on public.player_cloud_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.chess_ratings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  elo integer not null default 1200 check (elo >= 100),
  updated_at timestamptz not null default now()
);

alter table public.chess_ratings enable row level security;
create policy "players read chess ratings" on public.chess_ratings
  for select using (true);
create policy "users create own chess rating" on public.chess_ratings
  for insert with check (auth.uid() = user_id);
create policy "users update own chess rating" on public.chess_ratings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
