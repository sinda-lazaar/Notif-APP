# Access rules test (T27)

Owner: Role B (tasnim). Tests the rules written by Role A (T24, T25, T26), with real accounts, not as admin.

## Two layers

| Test | Where | What it proves |
|---|---|---|
| `scripts/test-db.sh` | Local Postgres, no network | Every rule, as the `authenticated` role with a real user id. Runs in seconds, before every pull request. |
| `tests/access-rules/run.mjs` | Development Supabase project | The same rules through the real API, with 3 real accounts. Required for T27. |

## Run the real-account test

1. On the development project, create 3 accounts and join each one with an invitation code:
   1 responsible, member 1, member 2.
2. `cd tests/access-rules && cp .env.example .env`, then fill in the URL, the anon key and the 3 logins.
   `.env` is ignored by git. Never use the service key here.
3. `npm install && npm test`

The script prints one PASS or FAIL line per rule and leaves test alerts whose text starts with `T27 test`.

## Results

The real-account test has no recorded run yet. Write each run here: date, who ran it, passed, failed, bug tickets.

Any FAIL becomes a bug ticket in ClickUp, tagged with the owner of the rule.
