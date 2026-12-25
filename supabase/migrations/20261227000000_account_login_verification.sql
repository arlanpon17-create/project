create table if not exists public.account_login_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  code_hash text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'used', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '5 minutes')
);

alter table public.account_login_requests enable row level security;
revoke all on public.account_login_requests from anon, authenticated;

alter table public.device_pairing_requests add column if not exists verification_code_hash text;
