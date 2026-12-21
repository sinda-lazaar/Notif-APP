# Alert App

Alert App is an internal app for the 10 to 40 members of Inceptum Junior Entreprise.
A responsible person sends a meeting, a task or a message.
Members get it on their phone and confirm with one tap: seen, yes, no, done, or refused with a reason.
If nobody confirms, the alert is sent again, up to a limit. Then the sender is told.
Alerts have three levels: normal, important and urgent. An urgent alert rings a locked Android phone like an alarm.

## Test the app on your phone

Want to try Alert App on an Android phone? Follow [docs/TESTING.md](docs/TESTING.md).
In short: clone the `sinda` branch into `C:\na`, get `.env` and `google-services.json` from Sinda,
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
| Alarm | Small native Android module (Kotlin) or a maintained notification library | Ring a locked phone for urgent alerts. Decided by the week-1 spike. |
| Backend | Supabase free plan (Postgres, Auth, Realtime, row-level security) | Data, login, live updates, access rules |
| Reminders | pg_cron job calling a Supabase Edge Function every minute | Re-send unconfirmed alerts and tell the sender |
| Push | Firebase Cloud Messaging (FCM), called from the Edge Function | Deliver alerts to phones |
| Builds | Local Android builds; Expo cloud builds as a backup | Produce the app for test phones |
| Tickets | ClickUp (ticket IDs: T1, T2, ...) | Plan and track work |

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| **Node.js** | **24 LTS** | Inside the range Expo SDK 58 supports. Do not use odd-numbered releases (23, 25). |
| **Expo SDK** | **58** (58.0.25) | Already installed in `app/`. |
| React Native | 0.88.1 | Set by Expo SDK 58. Do not change it separately. |
| React | 19.3.0 | Set by Expo SDK 58. |
| TypeScript | 6.0 | Set by Expo SDK 58. |
| **JDK** | **17** | The one bundled with Android Studio. |
| **Android Studio** | TBD: exact release agreed at kick-off | Everyone installs the same release. |
| Git | Any recent version | Does not need to match exactly. |
| A real Android phone with USB debugging turned on | See [docs/TEST_PHONES.md](docs/TEST_PHONES.md) | Needs Google Play services, so no recent Huawei phones. |

You install four of these yourself: Node.js, the Expo SDK (through `npm install` in `app/`), the JDK and Android Studio.
The other versions come with Expo SDK 58, and `app/package-lock.json` keeps them the same for everyone.
Always add packages with `npx expo install`, not `npm install`, so they match the SDK.

## Getting started

1. Get access to all shared tools. See [docs/SETUP_CHECKLIST.md](docs/SETUP_CHECKLIST.md).
2. Clone the repository:

   ```bash
   git clone https://github.com/000H2G000/Team-Notification-App.git
   cd Team-Notification-App
   ```

3. Copy the environment file and fill in the development values (ask the team):

   ```bash
   cp .env.example app/.env
   ```

   The `.env` file lives in `app/`, next to `package.json`. Expo reads it from there.

4. Install dependencies:

   ```bash
   cd app
   npm install
   ```

5. Connect your Android phone with USB debugging on.
6. Build and run the development build on your phone (the first build takes several minutes):

   ```bash
   npx expo run:android --device
   ```

   After that, unless native code or packages changed, start only the development server:

   ```bash
   npx expo start
   ```

7. Read [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) before your first branch.

## Folder map

```
Team-Notification-App/
├── README.md
├── .gitignore
├── .env.example
├── .github/
│   ├── pull_request_template.md
│   └── ISSUE_TEMPLATE/
│       └── bug_report.md
├── .nvmrc                      # Node.js version (24)
├── app/                        # Expo project (SDK 58), see app/README.md
│   ├── README.md
│   ├── app/                    # screens and navigation (Expo Router)
│   ├── src/                    # shared code: components, features, lib, types
│   ├── modules/alarm/          # native Android alarm module (Kotlin)
│   └── assets/
├── supabase/
│   ├── README.md
│   ├── migrations/             # database structure, one file per change
│   └── functions/              # Edge Functions (send alert, reminders)
└── docs/
    ├── CONTRIBUTING.md
    ├── AI_CODING_RULES.md
    ├── PROMPTS.md
    ├── TEST_PHONES.md
    └── SETUP_CHECKLIST.md
```

The full structure inside `app/` is described in [app/README.md](app/README.md).

## Links

- ClickUp space: `<ClickUp space link>`
- Supabase project (development): https://supabase.com/dashboard/project/vcbbqyzltuprxjfmlqoj ("Notification Project", API URL https://vcbbqyzltuprxjfmlqoj.supabase.co)
- Supabase project (real use): `<Supabase real-use project link>`
- Firebase project: `<Firebase project link>`
- Plan document: `<plan document link>`

## How we work

- Team rules: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md)
- Rules for coding with AI tools: [docs/AI_CODING_RULES.md](docs/AI_CODING_RULES.md)
