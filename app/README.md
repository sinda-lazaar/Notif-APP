# app/

This folder holds the Expo project (Expo SDK 58), generated in ticket T8.
Versions are listed in the [root README](../README.md#prerequisites).

The project uses Expo with a development build, TypeScript and Expo Router.

## Structure

The folders below exist. The screens are placeholders, and the empty folders hold a `.gitkeep` until their first file arrives.

```
app/
├── app/                        # screens and navigation (Expo Router)
│   ├── (auth)/                 # login, join with invitation code
│   ├── (member)/               # alert list, confirmation, settings
│   └── (sender)/               # send form, tracking screen
├── src/
│   ├── components/             # shared interface parts
│   ├── features/
│   │   ├── alerts/             # alert types, confirmation logic
│   │   ├── auth/               # session, roles
│   │   └── notifications/      # push handling, "ring this alert" interface
│   ├── lib/                    # Supabase client, helpers
│   └── types/
├── modules/
│   └── alarm/                  # native Android alarm module (Kotlin)
└── assets/
```

One line per folder:

- `app/` – screens and navigation, using Expo Router.
- `app/(auth)/` – login and joining with an invitation code.
- `app/(member)/` – alert list, confirmation, settings.
- `app/(sender)/` – send form and tracking screen.
- `src/components/` – interface parts shared by several screens.
- `src/features/alerts/` – alert types and confirmation logic.
- `src/features/auth/` – session and roles.
- `src/features/notifications/` – push handling and the "ring this alert" interface.
- `src/lib/` – Supabase client and helpers.
- `src/types/` – shared TypeScript types.
- `modules/alarm/` – native Android alarm module, in Kotlin.
- `assets/` – images, sounds and icons.

## The "ring this alert" interface

The rest of the app never talks to the alarm code directly.
It calls one small interface, for example "ring this alert" and "stop ringing".
In version 1, this interface uses the Android alarm (a Kotlin module or a notification library, decided by the week-1 spike).
Later, an iOS version can be added behind the same interface, without changing the screens or the alert logic.

## Checks

Run these before every pull request:

```bash
npm run typecheck
npm test
```

If `app/.env` is missing a value, the app opens on a screen that names the missing value.

## Firebase file

Push needs `app/google-services.json`, from the Firebase project (T7). It is not in the repository (it is in
`.gitignore`): copy it from the shared safe place before `npx expo run:android --device`. Without it the Android
build fails. The Android package name is `com.eya.alertapp`, as registered in the Firebase project `notifcation-app-7632a`
(app "Alert App"). Download `google-services.json` from that app's settings in the Firebase console.

## Developer tools

In a development build, open `alertapp://dev-tools` (for example `adb shell am start -d alertapp://dev-tools`)
to see and copy this phone's FCM token (T13), and to test the alarm (T47).
