-- T32: pg_cron job that calls the reminders function every minute
-- Second reviewer: Role A.
--
-- No secret is written here. The project URL and the service key are read
-- from Supabase Vault at run time. Create them once, by hand, in the SQL
-- editor of each project (see supabase/README.md):
--   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
--   select vault.create_secret('<service role key>', 'service_role_key');
--
-- See the job:   select * from cron.job where jobname = 'send-reminders';
-- See its runs:  select * from cron.job_run_details order by start_time desc limit 20;
-- Stop it:       select cron.unschedule('send-reminders');

do $outer$
begin
  -- pg_cron and pg_net exist on Supabase. On a plain local Postgres (tests)
  -- they do not, and this migration does nothing.
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net') then
    raise notice 'pg_cron or pg_net not available: reminder job not scheduled';
    return;
  end if;

  create extension if not exists pg_cron;
  create extension if not exists pg_net;

  perform cron.schedule(
    'send-reminders',
    '* * * * *',
    $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
               || '/functions/v1/send-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets
                                         where name = 'service_role_key')
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 30000
      );
    $job$
  );
end
$outer$;
