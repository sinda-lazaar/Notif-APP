# Data contract (T5)

Status: **draft, waiting for the agreement of all 4 members.**
Any later change is announced to the team before it is made.

All tables live in the `public` schema of Supabase. Row-level security is on for every table.
Times are `timestamptz` (UTC). Ids are `uuid` unless stated.

## Allowed values

| Name | Values |
|---|---|
| Member role | `member`, `responsible` |
| Alert type | `meeting`, `task`, `message` |
| Urgency | `normal`, `important`, `urgent` |
| Confirmation status | `not_confirmed` (default, nobody answered yet), `seen`, `yes`, `no`, `done`, `refused` |

Values outside these lists are refused by the database.

Answers offered per alert type (T40). **Proposal, to agree** (see open question 4):

| Type | Buttons |
|---|---|
| `meeting` | `yes`, `no` |
| `task` | `seen`, `done` |
| `message` | `seen` |

`refused` is always offered, with a required reason (T41).

## Tables

### `members` (T19)

| Column | Type | Notes |
|---|---|---|
| `id` | uuid, primary key | Same id as the Supabase Auth user |
| `full_name` | text, required | |
| `role` | text, required | `member` or `responsible`. Default `member`. A member cannot change it. |
| `created_at` | timestamptz | Default now |

### `invitation_codes` (T20)

| Column | Type | Notes |
|---|---|---|
| `code` | text, primary key | In capitals, without spaces around it |
| `role` | text, required | Role given to whoever uses the code. Default `member`. |
| `created_by` | uuid → `members.id` | The responsible who created it |
| `created_at` | timestamptz | Default now |
| `expires_at` | timestamptz, optional | Empty = never expires |
| `used_by` | uuid, optional | Set when used |
| `used_at` | timestamptz, optional | Set when used. Stays set if the account that used it is deleted (`used_by` becomes empty). |

Joining goes through the database function `join_with_code(code, full_name)`. Its errors are
`not_logged_in`, `already_member`, `invalid_code`, `code_already_used`, `code_expired`.

### `alerts` (T21)

| Column | Type | Notes |
|---|---|---|
| `id` | uuid, primary key | |
| `sender_id` | uuid → `members.id` | Always the logged-in sender. Empty once the sender's account is deleted. |
| `type` | text, required | Alert type |
| `urgency` | text, required | Urgency |
| `body` | text, required | The alert text, 1 to 2000 characters |
| `reminder_limit` | int, required | How many reminders at most. 0 to 20. Default 3. |
| `created_at` | timestamptz | Default now |

### `confirmations` (T22)

One row per alert and recipient. The rows are created with the alert by `create_alert` (see [Send flow](#send-flow)).

| Column | Type | Notes |
|---|---|---|
| `alert_id` | uuid → `alerts.id` | Primary key with `member_id` |
| `member_id` | uuid → `members.id` | The recipient |
| `status` | text, required | Confirmation status. Default `not_confirmed`. |
| `refusal_reason` | text | Required when `status` is `refused` |
| `confirmed_at` | timestamptz | Set by the database when the member answers |
| `reminders_sent` | int | Number of reminders sent. Default 0. |
| `last_sent_at` | timestamptz | When the last push (first send or reminder) went out |
| `limit_reached_at` | timestamptz | When the reminder limit was reached without an answer (T31) |

Live updates (Realtime) are on for this table.
A member can change only `status` and `refusal_reason`, and only on their own rows.

### `device_tokens` (T23)

| Column | Type | Notes |
|---|---|---|
| `token` | text, primary key | FCM token |
| `member_id` | uuid → `members.id` | Owner of the phone |
| `platform` | text | `android` for now |
| `updated_at` | timestamptz | Default now |

## Push message format (server → phone)

Every push is an FCM **data-only** message, so the app decides how to show it in every state (T46).
All values are strings.

| Key | When | Value |
|---|---|---|
| `kind` | always | `alert` (first send), `reminder`, `limit_reached` (to the sender, T31), `test` (T14) |
| `alert_id` | alert, reminder, limit_reached | Alert id |
| `type` | alert, reminder, limit_reached | Alert type |
| `urgency` | alert, reminder, limit_reached | Urgency |
| `body` | alert, reminder, limit_reached | Alert text, cut to 500 characters |
| `sender_name` | alert, reminder | Sender's full name |
| `reminder_count` | reminder | Number of this reminder, `1`, `2`… |
| `recipient_name` | limit_reached | Who never confirmed: a name, or `12 members` |

FCM settings per urgency (T29):

| Urgency | Android priority | Android channel on the phone |
|---|---|---|
| `normal` | `HIGH` (data-only pushes are dropped in the background otherwise) | `alerts-normal` (default sound) |
| `important` | `HIGH` | `alerts-important` (sound and vibration, heads-up) |
| `urgent` | `HIGH` | `alerts-urgent-ring` (vibration only; the app's alarm module plays the alarm sound, also on a silent phone, until the member reacts, T16, T48) |

A `limit_reached` push is sent with `HIGH` priority on channel `alerts-important`.

## Send flow

1. The sender's app calls the database function `create_alert(type, urgency, body, recipient_ids)`. It checks the rules (T26) and saves the alert and its `confirmations` rows together.
2. The app calls the Edge Function `send-alert` with `{ "alert_id": "...", "recipient_ids": ["..."] }`.
3. The function checks that the caller sent that alert, and pushes to every token of every recipient (T28).
4. Every minute, `send-reminders` re-sends to recipients still `not_confirmed`, up to `reminder_limit`, then tells the sender who never answered, in one push per alert (T30–T32).

## Open questions for the team

1. Can a plain `member` send normal and important alerts, or only a `responsible`? T26 only forbids urgent alerts to non-responsibles, but T38 shows the send screens to responsibles only. This draft follows both: the database allows it, the app shows it only to responsibles.
2. Time between two reminders: the cron job runs every minute (T32). This draft waits at least 50 seconds (so about 1 minute) between two pushes to the same recipient. The value is one setting in the reminders function.
3. Default `reminder_limit` of 3: to confirm.
4. Which answers each alert type offers: the table above is a proposal. The app reads it from one place (`app/src/types/contract.ts`), so changing it is a one-line change.
