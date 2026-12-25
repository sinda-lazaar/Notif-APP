-- Supabase no longer gives the app access to new tables on its own, so a new
-- project would answer "permission denied" everywhere. These grants say which
-- actions are possible at all; the access rules still decide which rows.

grant select on public.members, public.alerts, public.confirmations to authenticated;
grant insert on public.alerts to authenticated;
grant select, insert on public.invitation_codes to authenticated;
grant select, insert, update, delete on public.device_tokens to authenticated;

-- The keep-alive ping reads members without an account. The rules return no row.
grant select on public.members to anon;

-- The Edge Functions.
grant select, insert, update, delete
  on public.members, public.invitation_codes, public.alerts, public.confirmations, public.device_tokens
  to service_role;
