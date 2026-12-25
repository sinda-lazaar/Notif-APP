-- pg_cron logs every run (1440 a day) and never deletes them. Keep 7 days, so
-- the log does not fill the free plan's database.
-- See the job:  select * from cron.job where jobname = 'cron-history-cleanup';

do $outer$
begin
  -- A plain local Postgres (tests) has no pg_cron.
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron not available: history cleanup not scheduled';
    return;
  end if;

  perform cron.schedule(
    'cron-history-cleanup',
    '0 3 * * *',
    $job$delete from cron.job_run_details where end_time < now() - interval '7 days'$job$
  );
end
$outer$;
