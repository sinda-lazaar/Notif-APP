// Reads an FCM data message (data contract, push format) safely.
import { type AlertType, URGENCIES, type Urgency } from '@/types/contract';

export type PushKind = 'alert' | 'reminder' | 'limit_reached' | 'test';

export interface PushData {
  kind: PushKind;
  alertId: string | null;
  type: AlertType | null;
  urgency: Urgency;
  body: string;
  senderName: string;
  reminderCount: number;
  recipientName: string;
}

const KINDS: PushKind[] = ['alert', 'reminder', 'limit_reached', 'test'];
const TYPES: AlertType[] = ['meeting', 'task', 'message'];

export function parsePushData(data: Record<string, unknown> | undefined | null): PushData | null {
  if (!data) return null;
  const str = (k: string) => (typeof data[k] === 'string' ? (data[k] as string) : '');
  const kind = str('kind') as PushKind;
  if (!KINDS.includes(kind)) return null;
  const urgency = (URGENCIES as readonly string[]).includes(str('urgency'))
    ? (str('urgency') as Urgency)
    : 'normal';
  const type = TYPES.includes(str('type') as AlertType) ? (str('type') as AlertType) : null;
  return {
    kind,
    alertId: str('alert_id') || null,
    type,
    urgency,
    body: str('body'),
    senderName: str('sender_name'),
    reminderCount: Number.parseInt(str('reminder_count') || '0', 10) || 0,
    recipientName: str('recipient_name'),
  };
}

/** Urgent alerts and urgent reminders ring; the rest is a notification. */
export function shouldRing(p: PushData): boolean {
  return (p.kind === 'alert' || p.kind === 'reminder' || p.kind === 'test') && p.urgency === 'urgent';
}
