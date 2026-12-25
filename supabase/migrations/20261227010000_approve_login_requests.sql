alter table public.account_login_requests
  drop constraint if exists account_login_requests_status_check;

alter table public.account_login_requests
  add constraint account_login_requests_status_check
  check (status in ('pending', 'approved', 'verified', 'used', 'cancelled'));
