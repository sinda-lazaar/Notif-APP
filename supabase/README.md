# supabase/

This folder holds the backend: database structure and Edge Functions.

## Migrations

- The database structure lives in `migrations/`, one file per change.
- Never edit the structure by hand in the Supabase dashboard. Every change is a migration file, reviewed in a pull request.
- Access rules (row-level security) are part of the migrations. They need a second reviewer. See [../docs/CONTRIBUTING.md](../docs/CONTRIBUTING.md).
- The tables and allowed values are described in [../docs/DATA_CONTRACT.md](../docs/DATA_CONTRACT.md).
- Tests: `bash scripts/test-db.sh` from the repository root, with a local Postgres. It applies every migration, then runs `tests/db/`.

## Two projects

The backend is planned for two Supabase projects, so tests never touch the members' data:

| Project | Use |
|---|---|
| Development | Daily work and tests. Can be reset. |
| Real use | The members' real data. Changes arrive only through reviewed migrations. |

## Free plan limits we must handle

- The free plan pauses a project after one week of inactivity: see [Keep-alive ping](#keep-alive-ping-t33).
- The free plan has no automatic backups: see [Weekly database export](#weekly-database-export-t34).

## Edge Functions

They live in `functions/` and push alerts to phones through Firebase Cloud Messaging (FCM).
The Supabase secret key and the FCM credentials are stored in Supabase secrets only. Never in this repository.

| Function | Task | Called by |
|---|---|---|
| `test-push` | T14 | A team member with the secret key (curl, `apikey` header), to prove a push reaches a phone |
| `send-alert` | T28 | The sender's app, right after the database function `create_alert` saved the alert and its recipients. Pushes to every recipient token. |
| `send-reminders` | T30, T31 | pg_cron every minute (T32), or a person with the secret key. Re-sends to recipients who have not answered, up to the alert's reminder limit, then tells the sender who never answered. |

The functions use the project's secret key (`SUPABASE_SECRET_KEYS`, set by Supabase), or the older service_role key where
there is none.

Order when you deploy: migrations first, then the functions, then the app.

Secret needed: `FCM_SERVICE_ACCOUNT`, the Firebase service-account JSON (T7):

```
supabase secrets set FCM_SERVICE_ACCOUNT="$(cat path/to/service-account.json)"
supabase functions deploy test-push --no-verify-jwt
supabase functions deploy send-alert --no-verify-jwt       # checks the user itself
supabase functions deploy send-reminders --no-verify-jwt   # its own token check (T32)
```

Tests, from the repository root: `deno test --allow-env supabase/functions`

## Reminder job (T32)

The migration `20261220001200_cron_send_reminders.sql` schedules `send-reminders` every minute with pg_cron.
No key is stored by hand: the database generates a random token in Vault (`reminders_cron_token`), the job sends
it in the `x-cron-token` header, and the function checks it. Deploy `send-reminders` with **Verify JWT turned off**
(its own check replaces it).

Before applying that migration, store the project URL once per project (it is not a secret):

```sql
select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
```

| To | Run |
|---|---|
| See the job | `select * from cron.job where jobname = 'send-reminders';` |
| See if the last runs worked (status 200) | `select created, status_code, content, error_msg from net._http_response order by created desc limit 20;` |
| See if the job started (it says "succeeded" even when the function failed) | `select * from cron.job_run_details order by start_time desc limit 20;` |
| Stop it | `select cron.unschedule('send-reminders');` |

A second job, `cron-history-cleanup`, deletes the run history older than 7 days every night.

## Keep-alive ping (T33)

The free plan pauses a project after one week without activity. The GitHub Actions workflow
`.github/workflows/keep-alive.yml` sends a small read to the real-use project every 3 days.

- Setup, once: add the repository secrets `REAL_SUPABASE_URL` and `REAL_SUPABASE_ANON_KEY`.
- Last ping: GitHub, Actions tab, workflow "Keep Supabase awake". Each run shows its time and the HTTP answer.
- Ping by hand: the same page, "Run workflow".
- Cost: none. Actions minutes are free for public repositories. No billing card.
- Note: GitHub turns scheduled workflows off after 60 days without any commit in the repository. If that happens, the Actions page shows a button to turn it back on.

## Weekly database export (T34)

The free plan has no automatic backups. Once a week, the person in charge exports the real-use database.

**Person in charge:** Role B (tasnim).

**Where exports go:** the team's shared safe place. Never this repository.
The export script refuses to write inside the repository. No GitHub Actions job does it, because this repository is public.

**Every week:**

```bash
read -s REAL_DB_URL   # Supabase dashboard > Connect > Session pooler, real-use project
export REAL_DB_URL
./scripts/export-db.sh "/path/to/shared/safe/place"
```

**Restore test** (once, then after any big schema change), into the development project:

```bash
read -s DEV_DB_URL && export DEV_DB_URL
./scripts/restore-db.sh "/path/to/shared/safe/place/alert-app-real-YYYY-MM-DD.dump"
```

The restore script restores only the **rows** of the `public` schema. Before it, the project needs:

1. every migration in `migrations/` applied: the tables, access rules and privileges come from there;
2. the Auth users of the export, because the members table points to them. In a project without any account
   (a new one, after losing the real-use project) the script restores them too. If other accounts exist, the restore
   of `members` fails and the old data stays.

Never restore the structure with `pg_restore --no-privileges --clean`: it drops the privileges, and then any member
can make themselves responsible.
