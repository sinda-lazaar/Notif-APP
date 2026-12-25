# Alarm spike (T15–T18)

Owner: Role D (eya). Goal: an urgent alert rings a **locked** phone with the app **closed**, and keeps ringing until the member reacts.

## T15: notification library

| Item | Value |
|---|---|
| Library | Notifee `@notifee/react-native` 9.1.8 |
| How | FCM data message → background handler (`src/features/notifications/background.ts`) → Notifee notification on channel `alerts-urgent-alarm`, category ALARM, `loopSound` (Android insistent flag: the sound repeats until the user reacts), `fullScreenAction` (shown over the lock screen) |
| Code | Spike code now lives in `src/features/notifications/alarm.android.ts` (T48), with `channels.ts`, `background.ts`, `app/index.ts` |
| Watch out | Notifee's last release is from December 2024. Check first that the Android build works with this Expo SDK (React Native 0.88, new architecture). If the build fails, note it here and go to T16. |

### How to test (real phone, not the emulator)

1. Build the development build: `cd app && npx expo run:android --device`. Log in once.
2. Copy the phone's FCM token from `alertapp://dev-tools`.
3. Lock the phone. Close the app (swipe it away from recent apps).
4. Send an urgent test push (Role B, T14):
   `curl -X POST "$SUPABASE_URL/functions/v1/test-push" -H "apikey: $SUPABASE_SECRET_KEY" -H "Content-Type: application/json" -d '{"token":"<token>","urgency":"urgent"}'`
5. Expected: the screen turns on, the alert shows over the lock screen, the phone rings and keeps ringing until you touch it.

### Results

| Date | Phone | Android | Locked + closed: rang? | Kept ringing? | Notes |
|---|---|---|---|---|---|
| | | | | | |

## T16: Kotlin module (only if T15 is not reliable)

Small helper module in `app/modules/alarm`. Notifee still shows the notification. The module does the two things Notifee cannot:

- create the urgent channel with **alarm** sound, so it also rings on a silent phone;
- show the app over the lock screen **only while an alert rings**.

A full Kotlin alarm is not started: only if T17 shows that Notifee does not ring on a test phone.

## T17: every test phone

Results go in `docs/TEST_PHONES.md` (rang / did not ring / rang late, and the battery-saver setting to change).

## T18: decision

| | |
|---|---|
| Decision | TBD (notification library or Kotlin module) |
| Why | TBD (what was tried, results per phone) |
| Agreed by | TBD (all 4 members) |

When decided, update the Alarm row of the README stack table and log useful prompts in `docs/PROMPTS.md`.
