-- Completes 20261222000100, which repaired only the tables. A restore with
-- --no-privileges --clean also reopened the server-only functions to the app
-- and removed confirmations from the live updates.
-- Same statements as the original migrations: safe to run again.

revoke execute on function public.join_with_code(text, text) from public, anon;
revoke execute on function public.save_device_token(text, text) from public, anon;
revoke execute on function public.start_alert_delivery(uuid, uuid[], uuid) from public, anon, authenticated;
revoke execute on function public.claim_due_reminders(interval) from public, anon, authenticated;
revoke execute on function public.claim_limit_reached(interval) from public, anon, authenticated;

do $$
begin
  -- Exists only where pg_cron does (20261220001200).
  if to_regprocedure('public.reminders_cron_token_ok(text)') is not null then
    revoke execute on function public.reminders_cron_token_ok(text) from public, anon, authenticated;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'confirmations'
  ) then
    alter publication supabase_realtime add table public.confirmations;
  end if;
end $$;
