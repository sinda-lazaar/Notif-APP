# Alarm spike (T15–T18)

Owner: Role D (eya). Goal: an urgent alert rings a **locked** phone with the app **closed**, and keeps ringing until the member reacts.

## T15: notification library

| Item | Value |
|---|---|
| Library | Notifee `@notifee/react-native` 9.1.8 |
| How | FCM data message → background handler (`src/features/notifications/background.ts`) → Notifee notification on channel `alerts-urgent-ring`, category ALARM, `loopSound`, `ongoing`, `fullScreenAction` (shown over the lock screen), quick answer button |
| Code | `src/features/notifications/alarm.android.ts` (T48), with `channels.ts`, `background.ts`, `app/index.ts` |
| Build | OK on 2026-12-26: Notifee 9.1.8 builds with Expo SDK 58 / React Native 0.88 (development build, Windows) |

### How to test (real phone, not the emulator)

1. Build the development build: `cd app && npx expo run:android --device`.
2. Copy the phone's FCM token from Settings → Developer tools (`alertapp://dev-tools`).
3. Put the phone in silent (mute) mode. Lock it. Close the app (swipe it away from recent apps).
4. Send an urgent test push with the project's secret key (`sb_secret_…`). From the repository root, PowerShell:
   `$env:SERVICE_KEY="<sb_secret key>"` then `node scripts\send-test-push.mjs <token> urgent`
   (the script sends the key in both the `apikey` and `Authorization` headers, so it works with the deployed function and the current one).
5. Expected: the screen turns on, the red alarm screen shows over the lock screen, the phone plays its alarm sound in a loop until "Stop ringing" or an answer.

Development build only: when the app was closed, opening it shows the Expo "Development servers" screen first (connect to `http://localhost:8081`). A release build opens the app directly.

### Results with Notifee alone (notification sound)

| Date | Phone | Android | Test | Rang? | Notes |
|---|---|---|---|---|---|
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | Developer tools "Now" and 10 s locked, sound on | Yes | Red screen over the lock screen. Needed the Notifications volume turned up (Samsung has a separate slider) |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | Same, vibrate mode | Yes | |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | Same, **silent (mute) mode** | **No sound** | Notification sound is muted by mute mode |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | Real push from `test-push`, app closed + phone locked | Yes | Background handler works with the app closed |

## T16: Kotlin module

Local Expo module `app/modules/alarm`. Notifee still shows the notification. The module does what Notifee cannot:

- play the **alarm sound** with `MediaPlayer` on the alarm stream (`AudioAttributes.USAGE_ALARM`, like the Clock app), in a loop, with a partial wake lock, until the alert is stopped or answered (`AlarmPlayer` in `AlertAlarmModule.kt`). If the alarm volume is 0 it is raised to half;
- create the urgent channel `alerts-urgent-ring` **without sound** (vibration only), so the phone never plays two sounds at once. The older channels `alerts-urgent` and `alerts-urgent-alarm` are deleted;
- show the app over the lock screen **only while an alert rings** (`LockScreen.kt`).

Sound start: `alarm.ring()` (push) and the Notifee "delivered" event for alarms made by `ringLater` (Developer tools 10 s / 30 s). Sound stop: `alarm.stop()` ("Stop ringing", an answer, the quick answer button, or the alert answered elsewhere).

### Results

| Date | Phone | Android | Version | Test | Rang? | Notes |
|---|---|---|---|---|---|---|
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | Channel with **alarm sound** (`setSound` with `USAGE_ALARM`), no player | Mute mode | **No sound** | The red screen did not open either (fake-data bug below). A channel sound is still a notification sound for mute mode |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0)