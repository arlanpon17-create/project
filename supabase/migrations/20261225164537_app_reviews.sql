create table if not exists public.app_reviews (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review text not null check (char_length(review) between 5 and 1000),
  updated_at timestamptz not null default now()
);

alter table public.app_reviews enable row level security;
create policy "users can read their own review" on public.app_reviews
  for select using (auth.uid() = user_id);
create policy "users can insert their own review" on public.app_reviews
  for insert with check (auth.uid() = user_id);
create policy "users can update their own review" on public.app_reviews
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
