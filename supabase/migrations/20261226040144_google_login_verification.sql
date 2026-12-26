alter table public.account_login_requests
  add column if not exists login_type text not null default 'password' check (login_type in ('password', 'google')),
  add column if not exists token_hash text;
