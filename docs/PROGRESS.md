# Progress tracking

ClickUp task → member → Git branch → implementation → tests → commit → status.
Updated: 2026-12-20. ClickUp folder: Team-Notification-App.
Every commit message starts with the task number and ends with the ClickUp id, for example
`T19: members table ... #869fq1tf3`. Find a task's commit with `git log --all --grep "^T19:"`.

Status values:
- **Code done**: written, committed, the automated tests listed pass. Still needs the check in the last column before the ClickUp ticket is closed.
- **Needs a person**: cannot be done in code (accounts, dashboards, real phones, team decisions).
- **Not started**

## Branches

All work follows the team repository: screens in `app/app/` (Expo Router), shared code in `app/src/`
(`features/auth`, `features/alerts`, `features/notifications`, `lib`, `types`, `components`), file names in
kebab-case, single quotes.

| Branch | Member | Starts from | Content |
|---|---|---|---|
| `main` | team | – | The team repository (Team-Notification-App main, which already holds the Expo project from T8), the T5 data contract draft, these rules |
| `adem` | adem | `main` | T19–T22, T24–T26, then a merge of `sinda` up to T41 (the app), then T42–T44 |
| `tasnim` | tasnim | `main` | T23, T14, T28–T32, T27, T33, T34 |
| `sinda` | sinda | `main` | T9, T35–T41, then a merge of `eya` (phone setup), then T51 |
| `eya` | eya | `sinda` at T41 | T13, T15, T45–T50 |

### Merge order into `main` (one reviewed pull request each)

1. `adem` up to T26 is the database. `tasnim` needs it: merge **adem's database part first**, or merge `adem` and `tasnim` in that order.
2. `sinda` up to T41, then `eya`, then the rest of `sinda` (T51) and of `adem` (T42–T44).

In practice, with one pull request per branch: **sinda → eya → adem → tasnim**. Each later pull request then only shows that member's own commits.
All four branches merged together were checked on 2026-12-20: no conflict, all tests pass.

## Automated tests

| Command | Where | Result (2026-12-20) |
|---|---|---|
| `./scripts/test-db.sh` | Local Postgres 16, Supabase roles and `auth.uid()` reproduced | 83 checks pass |
| `deno test --allow-env supabase/functions` | Deno 2 | 11 pass, 3 functions type-check |
| `cd app && npm run typecheck && npm test` | Node 22 (the team uses 24) | type-check clean, 40 pass |
| `npx expo export --platform android` | Metro | Android bundle builds |
| `npx expo prebuild --platform android` | Scratch copy | Manifest has the notification, full-screen and lock-screen settings |

Not tested yet: a Gradle build of the Android app (no Android SDK here), and anything that needs a Supabase project, Firebase or a real phone.

## Tasks

| Task | ClickUp id | Member | Branch | Tests | Status | Still needed before closing |
|---|---|---|---|---|---|---|
| T1 Protect main | 869fq1te0 | adem | – | – | Needs a person | The repo is under Sinda's account: only the owner can set the rule. Who does it is the lead's call. |
| T2 Invite members | 869fq1te1 | adem | – | – | Needs a person | Accounts on GitHub, Supabase, Firebase, Expo, ClickUp |
| T3 Tool versions | 869fq1te2 | adem + team | `main` | – | Mostly done in the team repository | README lists Node 24, Expo SDK 58, JDK 17. Android Studio release is still "TBD" |
| T4 Supabase dev project | 869fq1te3 | adem | – | – | Needs a person | Create project, add link to README |
| T5 Data contract | 869fq1te4 | team | `main` | – | Draft | 4 members agree; answer the 4 open questions in the document |
| T6 Supabase real-use project | 869fq1te5 | adem | – | – | Needs a person |  |
| T7 Firebase + FCM secret | 869fq1te6 | tasnim | – | – | Needs a person | `supabase secrets set FCM_SERVICE_ACCOUNT=...` |
| T8 Expo project | 869fq1te7 | sinda | `main` | – | Done in the team repository (`app/`, Expo SDK 58) | Run on one real phone; close the ClickUp ticket |
| T9 Folders, client, .env | 869fq1te8 | sinda | `sinda` | 2 unit | Code done | Folders were already in the team repository |
| T10 Dev build on each phone | 869fq1te9 | team | – | – | Needs a person | Each member |
| T11 Signing key | 869fq1tea | eya | – | – | Needs a person | Create, back up, 2 people know where |
| T12 TEST_PHONES.md | 869fq1teb | eya | – | – | Needs a person | Fill the table |
| T13 FCM token on a phone | 869fq1tex | eya | `eya` | type-check | Code done | Real phone + `google-services.json` |
| T14 Test push from Edge Function | 869fq1tey | tasnim | `tasnim` | 2 unit (JWT signing) | Code done | Needs T7, then a push to a real phone |
| T15 Ring with a library | 869fq1tez | eya | `eya` | 4 unit | Code done | Real phone test, results in docs/ALARM_SPIKE.md. Notifee's last release is Dec 2024: check the build first |
| T16 Kotlin module | 869fq1tf0 | eya | – | – | Not started | Only if T15 is not reliable |
| T17 Ring test on every phone | 869fq1tf1 | eya + team | – | – | Needs a person |  |
| T18 Alarm decision | 869fq1tf2 | eya + team | – | – | Needs a person | Decision written in docs/ALARM_SPIKE.md |
| T19 Members and roles | 869fq1tf3 | adem | `adem` | 4 DB | Code done | Run on dev project |
| T20 Invitation codes | 869fq1tf4 | adem | `adem` | 10 DB | Code done |  |
| T21 Alerts table | 869fq1tf5 | adem | `adem` | 6 DB | Code done |  |
| T22 Confirmations table | 869fq1tf6 | adem | `adem` | 10 DB | Code done |  |
| T23 Device tokens table | 869fq1tf7 | tasnim | `tasnim` | 7 DB | Code done |  |
| T24 Rule: own alerts | 869fq1tf8 | adem (review: tasnim) | `adem` | 10 DB | Code done | Hand review by 2 people |
| T25 Rule: sender sees sent | 869fq1tf9 | adem (review: tasnim) | `adem` | 7 DB | Code done | Hand review by 2 people |
| T26 Rule: urgent = responsibles | 869fq1tfa | adem (review: tasnim) | `adem` | 8 DB | Code done | Hand review by 2 people |
| T27 Test rules with real accounts | 869fq1tfb | tasnim | `tasnim` | script ready | Code done | Run `tests/access-rules` on the dev project, write results |
| T28 send-alert function | 869fq1tgj | tasnim | `tasnim` | 9 DB + 3 unit | Code done | Deploy, test with a real phone |
| T29 Push per urgency | 869fq1tgn | tasnim | `tasnim` | 4 unit | Code done | Real phone, 3 levels |
| T30 Reminders function | 869fq1tgp | tasnim (review: adem) | `tasnim` | 8 DB + 1 unit | Code done | Second review |
| T31 Tell sender at limit | 869fq1tgq | tasnim (review: adem) | `tasnim` | 4 DB + 1 unit | Code done | Second review |
| T32 pg_cron job | 869fq1tgr | tasnim (review: adem) | `tasnim` | skipped locally (no pg_cron) | Code done | Vault secrets on the project, then check one run |
| T33 Keep-alive ping | 869fq1tgt | tasnim | `tasnim` | YAML valid | Code done | Add the 2 repository secrets, run once |
| T34 Weekly export | 869fq1tgu | tasnim | `tasnim` | export + restore on local DB | Code done | Real export to the safe place, one restore test |
| T35 Fake data and types | 869fq1tgv | sinda | `sinda` | 4 unit | Code done |  |
| T36 Login and session | 869fq1tgw | sinda (review: eya) | `sinda` | 4 unit | Code done | Second review |
| T37 Join with code | 869fq1tgx | sinda (review: eya) | `sinda` | 1 unit | Code done | Second review; works against real T20 on dev project. "Confirm email" must be off on the project, or members confirm then log in |
| T38 Navigation by role | 869fq1tgy | sinda | `sinda` | 4 unit | Code done |  |
| T39 Alert list, live | 869fq1tgz | sinda | `sinda` | 4 unit | Code done | Check on real tables |
| T40 Detail, one-tap answer | 869fq1th0 | sinda | `sinda` | 2 unit | Code done | Check on real tables |
| T41 Refuse with reason | 869fq1th1 | sinda | `sinda` | 3 unit | Code done | Check on real tables |
| T42 Send form | 869fq1th2 | adem | `adem` | 3 unit | Code done | Check on dev project |
| T43 Urgent only for responsibles | 869fq1th3 | adem | `adem` | 1 unit | Code done |  |
| T44 Tracking screen | 869fq1th7 | adem | `adem` | 2 unit | Code done | Check live updates on dev project |
| T45 Save FCM token | 869fq1tha | eya | `eya` | type-check | Code done | Real phone |
| T46 Push in every app state | 869fq1thc | eya | `eya` | 3 unit | Code done | Real phone, 3 states |
| T47 Test ring button | 869fq1thd | eya | `eya` | type-check | Code done | Real phone |
| T48 Ring interface | 869fq1the | eya (review: sinda) | `eya` | 2 unit, bundle | Code done | Waits for T18; second review |
| T49 Lock-screen alarm | 869fq1thf | eya (review: sinda) | `eya` | prebuild manifest | Code done | Waits for T18; every test phone; second review |
| T50 Permission steps | 869fq1thg | eya | `eya` | 1 unit | Code done | Brand tips from T17 |
| T51 Settings screen | 869fq1thj | sinda | `sinda` | type-check | Code done |  |
| T52 "Ready when" check | 869fq1thk | team | – | – | Needs a person |  |
| T53 Locked-phone test round | 869fq1thm | eya + team | – | – | Needs a person |  |
| T54 Trial with real members | 869fq1thn | team | – | – | Needs a person |  |

## Files touched by a member other than their main owner

These are dependencies, not reassigned tasks. The owner of the file reviews the pull request.

| File | Main owner | Changed by | Why |
|---|---|---|---|
| `app/package.json` (`main` entry), `app/index.ts` | team (T8) | eya (T15) | The background push handler must load before the app |
| `app/app.json` (Firebase, Android package `org.inceptum.alertapp`, permissions, lock-screen plugin) | team (T8) | eya (T13, T15, T49) | Push and alarm settings. The package name is new: confirm it before creating the Android app in Firebase (T7) |
| `app/src/features/auth/session.tsx` (`signOut`) | sinda (T36) | eya (T45) | Remove the phone's token before logout |
| `app/app/_layout.tsx` (one line) | sinda (T36) | eya (T45, T46) | Mount push handling |
| `app/app/(sender)/send.tsx` | adem (T42) | sinda (T38) | T38 left a placeholder for the sender area |
| `app/app/(member)/dev-tools.tsx`, `ring/[id].tsx`, `phone-setup.tsx` | eya | – | Eya's screens inside the member area |
| `app/src/features/alerts/data/sender.ts` | adem | – | Kept apart from `source.ts` (sinda) on purpose |
