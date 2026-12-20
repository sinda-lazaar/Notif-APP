-- T32: pg_cron job that calls the reminders function every minute
-- Second reviewer: Role A.
--
-- No key is stored or typed by anyone. The database generates a random token
-- (Vault secret "reminders_cron_token"); the job sends it in the x-cron-token
-- header and send-reminders checks it with reminders_cron_token_ok().
-- send-reminders runs with "Verify JWT" turned off (its own check replaces it).
--
-- Once per project, store the project URL (not a secret) in the SQL editor:
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--
-- See the job:   select * from cron.job where jobname = 'send-reminders';
-- See its runs:  select * from cron.job_run_details order by start_time desc limit 20;
-- Stop it:       select cron.unschedule('send-reminders');

do $outer$
begin
  -- pg_cron, pg_net and Vault exist on Supabase. On a plain local Postgres
  -- (tests) they do not, and this migration does nothing.
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net')
     or not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'pg_cron, pg_net or Vault not available: reminder job not scheduled';
    return;
  end if;

  create extension if not exists pg_cron;
  create extension if not exists pg_net;

  if not exists (select 1 from vault.secrets where name = 'reminders_cron_token') then
    perform vault.create_secret(gen_random_uuid()::text || gen_random_uuid()::text, 'reminders_cron_token');
  end if;

  execute $fn$
    create or replace function public.reminders_cron_token_ok(p_token text) returns boolean
    language sql stable security definer set search_path = public as $body$
      select coalesce(
        (select decrypted_secret = p_token from vault.decrypted_secrets where name = 'reminders_cron_token'),
        false)
    $body$
  $fn$;
  revoke execute on function public.reminders_cron_token_ok(text) from public, anon, authenticated;
  grant execute on function public.reminders_cron_token_ok(text) to service_role;

  perform cron.schedule(
    'send-reminders',
    '* * * * *',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
               || '/functions/v1/send-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-token', (select decrypted_secret from vault.decrypted_secrets
                           where name = 'reminders_cron_token')
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 30000
      );
    $job$
  );
end
$outer$;
