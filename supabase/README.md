# supabase/

This folder holds the backend: database structure and Edge Functions.

## Migrations

- The database structure lives in `migrations/`, one file per change.
- Never edit the structure by hand in the Supabase dashboard. Every change is a migration file, reviewed in a pull request.
- Access rules (row-level security) are part of the migrations. They need a second reviewer. See [../docs/CONTRIBUTING.md](../docs/CONTRIBUTING.md).

## Edge Functions

- Edge Functions live in `functions/`.
- Planned functions: send an alert, and send reminders.
- A pg_cron job calls the reminders function every minute.
- The functions call Firebase Cloud Messaging to push alerts to phones.
- The Supabase service key and the FCM credentials are stored in Supabase secrets only. Never in this repository.

## Two projects

We use two Supabase projects:

| Project | Use |
|---|---|
| Development | Daily work and tests. Can be reset. |
| Real use | The members' real data. Changes arrive only through reviewed migrations. |

## Free plan limits we must handle

- The free plan pauses a project after one week of inactivity.
  We need a keep-alive ping so the real-use project never pauses.
- The free plan has no automatic backups.
  We need a weekly export of the real-use database, stored in a shared safe place.

Both tasks must have a ticket and an owner.

## Functions

| Function | Task | Called by |
|---|---|---|
| `test-push` | T14 | A team member with the service key (curl), to prove a push reaches a phone |
| `send-alert` | T28 | The sender's app, right after inserting the alert. Creates the confirmation rows and pushes to every recipient token. |
| `send-reminders` | T30, T31 | pg_cron every minute (T32), service key only. Re-sends to recipients who have not answered, up to the alert's reminder limit. |

Secret needed: `FCM_SERVICE_ACCOUNT`, the Firebase service-account JSON (T7):

```
supabase secrets set FCM_SERVICE_ACCOUNT="$(cat path/to/service-account.json)"
supabase functions deploy test-push --no-verify-jwt
supabase functions deploy send-alert
supabase functions deploy send-reminders --no-verify-jwt
```

Tests: `deno test --allow-env supabase/functions`
