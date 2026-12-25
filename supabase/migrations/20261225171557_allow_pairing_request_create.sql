grant insert on public.device_pairing_requests to authenticated;

create policy "users create their own device pairing requests"
  on public.device_pairing_requests for insert to authenticated
  with check (auth.uid() = owner_user_id);
