# Setup checklist

Tick each item when it is done.

> **Rule: nobody enters a billing card on any service.**

## Shared accounts

All services are created under one Inceptum email: `<shared Inceptum email>`.
Each member gets their own login.

- [ ] GitHub: repository created, all members invited.
- [ ] Supabase: organisation created, all members invited.
- [ ] Firebase: project created, all members invited.
- [ ] Expo: account or organisation created, all members invited.
- [ ] ClickUp: space created, all members invited.

## Each member's computer

Repeat for each member.

| Member | Tools installed | Same versions as the team | Development build runs on a real phone |
|---|---|---|---|
| | [ ] | [ ] | [ ] |
| | [ ] | [ ] | [ ] |
| | [ ] | [ ] | [ ] |
| | [ ] | [ ] | [ ] |

Tools: Git, Node.js LTS, Android Studio with the Android SDK. Versions are listed in the [README](../README.md#prerequisites).

## Backend

- [ ] Supabase project for development created.
- [ ] Supabase project for real use created.
- [ ] Firebase project created, used for push only.
- [ ] Supabase service key and FCM credentials stored in Supabase secrets, not in the repository.
- [ ] Keep-alive ping and weekly export planned (see [supabase/README.md](../supabase/README.md)).

## Signing key

- [ ] Android signing key created once.
- [ ] Signing key and its passwords backed up in a shared safe place: `<shared safe place>`.
- [ ] Signing key is not in the repository.

## Ready when

- [ ] Every member builds and runs the app on a real phone.
- [ ] A test push sent from Supabase reaches a phone.
- [ ] Everyone can access all tools.
