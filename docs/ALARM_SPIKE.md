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
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | `AlarmPlayer` + silent channel | Developer tools "Now", mute mode | Yes | Alarm sound in a loop, red screen |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | `AlarmPlayer` + silent channel | 10 s, phone locked, mute mode | Yes | Screen turns on, red screen over the lock screen |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | `AlarmPlayer` + silent channel | Real push from `test-push`, app closed + phone locked + mute mode | Yes | |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | `AlarmPlayer` + silent channel | "Stop ringing", sound on | Stops | One alarm sound only. Samsung plays one short notification beep when the full-screen notification appears, then the alarm |
| 2026-12-26 | Samsung S22 Ultra (SM-S908B) | 16 (One UI 8.0) | `AlarmPlayer` + silent channel | End to end: urgent alert sent from a responsible account in the app, phone locked + mute mode | Yes | Red screen with the answer button, answered "Seen", the answer shows in Tracking |

### Bugs found and fixed during the tests

- The red alarm screen did not open in fake-data mode: `PushHandling` (which mounts `OpenRingingAlarm`) was only mounted with the real backend. Fixed in `src/features/notifications/device-token-sync.tsx`: push handling, the alarm screen and the first-start setup run whenever a member is logged in; only the token sync needs the real backend.
- "Stop ringing and open" on a test alarm opened "This alert does not exist". Fixed in `app/(member)/ring/[id].tsx`: for test alarms (`dev-test`, `test`) the button is "Stop ringing" and goes back to the alert list.
- Found in review: on Android 14+ an unlocked phone can swipe the ringing notification away, and the sound went on. Fixed in `alarm.android.ts`, `background.ts` and `push-handling.tsx`: the Notifee "dismissed" event of a `ring-…` notification stops the sound (`alarm.dismissed`). Tested on 2026-12-26 (S22 Ultra, Android 16): the sound stops on swipe. If the alert is not answered, the reminders bring it back.

## T17: every test phone

Results go in [docs/TEST_PHONES.md](TEST_PHONES.md) (rang / did not ring / rang late, and the battery-saver setting to change). Tested so far: Samsung S22 Ultra only.

## T18: decision

| | |
|---|---|
| Decision | Notifee for the notification, the screen over the lock screen and the quick answer + Kotlin module (T16) for the alarm sound (`AlarmPlayer` on the alarm stream) and the lock-screen permission |
| Why | Notifee alone, and a channel with alarm sound, stay silent in mute mode. With `AlarmPlayer` the phone rings in mute mode too, app closed and phone locked (S22 Ultra, Android 16) |
| Agreed by | Waiting for the agreement of all 4 members |

When decided, update the Alarm row of the README stack table and log useful prompts in [docs/PROMPTS.md](PROMPTS.md).
