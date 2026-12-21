// Builds the push messages described in docs/DATA_CONTRACT.md.
// Pure functions: no network, easy to test.

import type { FcmMessage } from "./fcm.ts";

export type Urgency = "normal" | "important" | "urgent";
export type AlertType = "meeting" | "task" | "message";

export interface AlertForPush {
  id: string;
  type: AlertType;
  urgency: Urgency;
  body: string;
}

const BODY_MAX = 500;

function cut(text: string): string {
  return text.length <= BODY_MAX ? text : text.slice(0, BODY_MAX - 1) + "…";
}

/**
 * FCM settings per urgency (T29, data contract).
 * - urgent: HIGH priority, so FCM delivers it at once, even when the phone is
 *   idle (Doze). Kept up to 1 hour if the phone is offline; reminders (T30)
 *   cover the rest.
 * - important: HIGH priority too, but the phone shows it as a notification,
 *   not an alarm (different channel).
 * - normal: NORMAL priority, may wait for the phone's next wake-up.
 * The phone picks its sound and channel from the urgency in the data.
 */
export function androidFor(urgency: Urgency): FcmMessage["android"] {
  switch (urgency) {
    case "urgent":
    case "important":
      return { priority: "HIGH", ttl: "3600s" };
    default:
      return { priority: "NORMAL", ttl: "86400s" };
  }
}

/** Android channel the phone uses for this urgency (see the data contract). */
export function channelFor(urgency: Urgency): string {
  return `alerts-${urgency}`;
}

export function alertPush(
  token: string,
  alert: AlertForPush,
  senderName: string,
): FcmMessage {
  return {
    token,
    data: {
      kind: "alert",
      alert_id: alert.id,
      type: alert.type,
      urgency: alert.urgency,
      body: cut(alert.body),
      sender_name: senderName,
    },
    android: androidFor(alert.urgency),
  };
}

export function reminderPush(
  token: string,
  alert: AlertForPush,
  senderName: string,
  reminderCount: number,
): FcmMessage {
  const msg = alertPush(token, alert, senderName);
  return { ...msg, data: { ...msg.data, kind: "reminder", reminder_count: String(reminderCount) } };
}

/** T31: tells the sender that a recipient never answered. */
export function limitReachedPush(token: string, alert: AlertForPush, recipientName: string): FcmMessage {
  return {
    token,
    data: {
      kind: "limit_reached",
      alert_id: alert.id,
      type: alert.type,
      urgency: alert.urgency,
      body: cut(alert.body),
      recipient_name: recipientName,
    },
    android: androidFor("important"),
  };
}
