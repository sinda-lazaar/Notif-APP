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

function androidFor(_urgency: Urgency): FcmMessage["android"] {
  return { priority: "HIGH" };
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
