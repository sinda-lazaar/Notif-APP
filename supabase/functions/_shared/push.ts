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
  return text.length <= BODY_MAX ? text : text.slice(0, BODY_MAX - 1).replace(/[\uD800-\uDBFF]$/, "") + "…"; // never half an emoji
}

/**
 * FCM settings per urgency (T29, data contract).
 * - urgent: HIGH priority, so FCM delivers it at once, even when the phone is
 *   idle (Doze). Kept up to 1 hour if the phone is offline; reminders (T30)
 *   cover the rest.
 * - important: HIGH priority too, but the phone shows it as a notification,
 *   not an alarm (different channel).
 * - normal: HIGH priority as well: every push is data-only, and Android only
 *   lets a backgrounded app handle a data-only push sent with HIGH priority
 *   (otherwise it is dropped). Kept up to 24 hours if the phone is offline.
 * The phone picks its sound and channel from the urgency in the data.
 */
export function androidFor(urgency: Urgency): FcmMessage["android"] {
  switch (urgency) {
    case "urgent":
    case "important":
      return { priority: "HIGH", ttl: "3600s" };
    default:
      return { priority: "HIGH", ttl: "86400s" };
  }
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

/** A row of claim_limit_reached: one per recipient and phone of the sender. */
export type LimitRow = Omit<AlertForPush, "id"> & {
  alert_id: string;
  recipient_id: string;
  recipient_name: string;
  sender_token: string | null;
};

/** One push per alert and phone of the sender, not one per silent member. */
export function groupLimits(rows: LimitRow[]): { token: string | null; alert: AlertForPush; who: string }[] {
  const groups = new Map<string, LimitRow[]>();
  for (const r of rows) {
    const key = `${r.alert_id}/${r.sender_token}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.values()].map((g) => ({
    token: g[0].sender_token,
    alert: { id: g[0].alert_id, type: g[0].type, urgency: g[0].urgency, body: g[0].body },
    who: g.length === 1 ? g[0].recipient_name : `${g.length} members`,
  }));
}

/** T31: tells the sender who never answered: a name, or "12 members". */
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
