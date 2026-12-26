# Alert App

Alert App is an internal app for the 10 to 40 members of Inceptum Junior Entreprise.
A responsible person sends a meeting, a task or a message.
Members get it on their phone and confirm with one tap: seen, yes, no, done, or refused with a reason.
If nobody confirms, the alert is sent again, up to a limit. Then the sender is told.
Alerts have three levels: normal, important and urgent. An urgent alert rings a locked Android phone like an alarm.

## Test the app on your phone

Want to try Alert App on an Android phone? Follow [docs/TESTING.md](docs/TESTING.md).
In short: clone this repository into `C:\na`, get `.env` and `google-services.json` from Sinda,
run `scripts\windows\fix-long-paths.bat` once, then `scripts\windows\build-and-run.bat`.

## Scope of version 1

In scope:

- Android only. iOS comes in a later phase (we have no Apple Developer account).
- Everything runs on free plans. Nobody enters a billing card on any service.
- Three alert types: meeting, task, message.
- One-tap confirmation: seen / yes / no / done / refused with a reason.
- Automatic reminders until a limit, then the sender is told.
- Three urgency levels: normal, important, urgent.
- Urgent alerts ring a locked Android phone like an alarm.
- Only responsibles can send urgent alerts.

Out of scope:

- Chat
- Calendar
- Location
- Web admin page
- Publishing on an app store

## Stack

| Layer | Tool | Purpose |
|---|---|---|
| App | React Native with Expo (development build, TypeScript, Expo Router) | The Android app members use |
| Alarm | Notifee (notification and full-screen alarm) with a small Kotlin module (alarm sound, lock screen) | Ring a locked phone for urgent alerts, also in mute mode. Tested so far on a Samsung S22 Ultra (Android 16). See [docs/ALARM_SPIKE.md](docs/ALARM_SPIKE.md). |
| Backend | Supabase free plan (Postgres, Auth, Realtime, row-level security) | Data, login, live updates, access rules |
| Reminders | pg_cron job calling a Supabase Edge Function every minute | Re-send unconfirmed alerts and tell the sender |
| Push | Firebase Cloud Messaging (FCM), called from the Edge Functions | Deliver alerts to phones |
| Builds | Local Android builds | Produce the app for test phones |
| Tickets | ClickUp (ticket IDs: T1, T2, ...) | Plan and track work |

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| **Node.js** | **24 LTS** | Inside the range Expo SDK 58 supports. Do not use odd-numbered releases (23, 25). |
| **Expo SDK** | **58** (58.0.25) | Already installed in `app/`. |
| React Native | 0.88.1 | Set by Expo SDK 58. Do not change it separately. |
| React | 19.3.0 | Set by Expo SDK 58. |
| TypeScript | 6.0 | Set by Expo SDK 58. |
| **JDK** | **17** | [Temurin 17](https://adoptium.net). `java -version` must show 17. |
| **Android Studio** | A recent version | Open it once so it installs the Android SDK. |
| Git | Any recent version | Does not need to match exactly. |
| A real Android phone with USB debugging turned on | See [docs/TEST_PHONES.md](docs/TEST_PHONES.md) | Needs Google Play services, so no recent Huawei phones. |

You install four of these yourself: Node.js, the Expo SDK (through `npm install` in `app/`), the JDK and Android Studio.
The other versions come with Expo SDK 58, and `app/package-lock.json` keeps them the same for everyone.
Always add packages with `npx expo install`, not `npm install`, so they match the SDK.

## Getting started

1. Get access to all shared tools. See [docs/SETUP_CHECKLIST.md](docs/SETUP_CHECKLIST.md).
2. Clone the repository:

   ```bash
   git clone https://github.com/sinda-lazaar/Notif-APP.git
   cd Notif-APP
   ```

   On Windows, clone into a short folder such as `C:\na`, or the Android build can fail. See [docs/TESTING.md](docs/TESTING.md).

3. Copy the environment file and fill in the development values (ask the team):

   ```bash
   cp .env.example app/.env
   ```

   The `.env` file lives in `app/`, next to `package.json`. Expo reads it from there.

4. Put `google-services.json` in `app/` too (ask the team). The Android build fails without it.
   See [app/README.md](app/README.md#firebase-file).
5. Install dependencies:

   ```bash
   cd app
   npm install
   ```

6. Connect your Android phone with USB debugging on.
7. Build and run the development build on your phone (the first build takes several minutes):

   ```bash
   npx expo run:android --device
   ```

   After that, unless native code or packages changed, start only the development server:

   ```bash
   npx expo start
   ```

8. Read [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) before your first branch.

## Tests

GitHub Actions runs all of these on every pull request (`.github/workflows/tests.yml`).

| What | Command, from the repository root | Needs |
|---|---|---|
| App | `cd app && npm run typecheck && npm test && npx eslint app src` | Node.js 24 |
| Edge Functions | `deno test --allow-env supabase/functions` | Deno 2 |
| Database and access rules | `bash scripts/test-db.sh` | A local Postgres |

The access rules also have a test with real accounts: [docs/ACCESS_RULES_TEST.md](docs/ACCESS_RULES_TEST.md).

## Folder map

```
Notif-APP/
├── .env.example                # copy to app/.env
├── .nvmrc                      # Node.js version (24)
├── .github/
│   ├── workflows/              # tests on pull requests, keep-alive ping
│   ├── ISSUE_TEMPLATE/
│   └── pull_request_template.md
├── app/                        # Expo project (SDK 58), see app/README.md
│   ├── app/                    # screens and navigation (Expo Router)
│   ├── src/                    # shared code: components, features, lib, types
│   ├── modules/alarm/          # native Android alarm module (Kotlin)
│   └── assets/
├── supabase/                   # backend, see supabase/README.md
│   ├── migrations/             # database structure, one file per change
│   └── functions/              # Edge Functions (send alert, reminders, test push)
├── tests/
│   ├── db/                     # database tests, run by scripts/test-db.sh
│   └── access-rules/           # access rules test with real accounts
├── scripts/                    # database tests, export, restore, test push
│   └── windows/                # build and run the app on Windows
└── docs/
    ├── TESTING.md              # install and try the app on a phone
    ├── CONTRIBUTING.md         # team rules
    ├── AI_CODING_RULES.md      # rules for coding with AI tools
    ├── PROMPTS.md
    ├── DATA_CONTRACT.md        # tables, allowed values, access rules
    ├── ACCESS_RULES_TEST.md
    ├── ALARM_SPIKE.md          # how the alarm works, test results
    ├── TEST_PHONES.md
    ├── SETUP_CHECKLIST.md
    └── PROGRESS.md             # ticket status on 2026-12-20
```

The full structure inside `app/` is described in [app/README.md](app/README.md).

## Links

- Supabase project (development): https://supabase.com/dashboard/project/vcbbqyzltuprxjfmlqoj ("Notification Project", API URL https://vcbbqyzltuprxjfmlqoj.supabase.co)
- Firebase project: https://console.firebase.google.com/project/notifcation-app-7632a

## How we work

- Team rules: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)
- Rules for coding with AI tools: [docs/AI_CODING_RULES.md](docs/AI_CODING_RULES.md)
