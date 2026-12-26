# app/

This folder holds the Expo project (Expo SDK 58): the Android app members use.
Versions are listed in the [root README](../README.md#prerequisites).

The project uses Expo with a development build, TypeScript and Expo Router.

## Structure

```
app/
├── app/                        # screens and navigation (Expo Router)
│   ├── (auth)/                 # login, join with invitation code
│   ├── (member)/               # alert list, answer, alarm screen, phone setup, settings
│   └── (sender)/               # send form, tracking (responsibles only)
├── src/
│   ├── components/             # shared interface parts
│   ├── features/
│   │   ├── alerts/             # alert data (Supabase or fake), answers, send form
│   │   ├── auth/               # session, roles
│   │   └── notifications/      # push handling, "ring this alert" interface
│   ├── lib/                    # Supabase client, helpers
│   └── types/                  # types that match docs/DATA_CONTRACT.md
├── modules/
│   └── alarm/                  # native Android alarm module (Kotlin)
└── assets/                     # images
```

## The "ring this alert" interface

The rest of the app never talks to the alarm code directly.
It calls one small interface, `alarm` in `src/features/notifications/` (types in `alarm-types.ts`): for example `ring` and `stop`.
On Android (`alarm.android.ts`), Notifee shows the notification and the full-screen alarm. The Kotlin module `modules/alarm` plays
the alarm sound, also in mute mode, and shows the app over the lock screen. Details and test results: [ALARM_SPIKE.md](../docs/ALARM_SPIKE.md).
Later, an iOS version can be added behind the same interface, without changing the screens or the alert logic.

## Checks

Run these before every pull request:

```bash
npm run typecheck
npm test
npx eslint app src
```

If `app/.env` is missing a value, the app opens on a screen that names the missing value.

To work without Supabase data, set `EXPO_PUBLIC_USE_FAKE_DATA=true` in `app/.env`: a development build then shows fake members and alerts.

## Firebase file

Push needs `app/google-services.json`, from the Firebase project (T7). It is not in the repository (it is in
`.gitignore`): copy it from the shared safe place before `npx expo run:android --device`. Without it the Android
build fails. The Android package name is `com.eya.alertapp`, as registered in the Firebase project `notifcation-app-7632a`
(app "Alert App"). Download `google-services.json` from that app's settings in the Firebase console.

## Developer tools

In a development build, open Settings → **Developer tools**, or `alertapp://dev-tools` (for example `adb shell am start -d alertapp://dev-tools`)
to see and copy this phone's FCM token (T13), and to test the alarm (T47).

To test the alarm on a locked phone with the app closed, use the release build. See [TESTING.md](../docs/TESTING.md#5-build-and-install-the-app).
