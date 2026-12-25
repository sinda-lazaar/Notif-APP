// Text and target screen of a push notification. No React Native imports, so it can be tested in Node.
import type { PushData } from '@/features/notifications/push-data';

export function notificationText(p: PushData): { title: string; body: string } {
  if (p.kind === 'limit_reached') {
    return { title: `${p.recipientName || 'A member'} never answered`, body: p.body };
  }
  if (p.kind === 'reminder') {
    return { title: `Reminder ${p.reminderCount}: ${p.senderName || 'alert'}`, body: p.body };
  }
  if (p.kind === 'test') return { title: 'Test push', body: p.body };
  return { title: p.senderName ? `Alert from ${p.senderName}` : 'New alert', body: p.body };
}

/** Same id = Android replaces the earlier notification. One per member who never answered. */
export function notificationId(p: PushData): string | undefined {
  if (!p.alertId) return undefined;
  return p.kind === 'limit_reached'
    ? `${p.kind}-${p.alertId}-${p.recipientName}`
    : `${p.kind}-${p.alertId}`;
}

/** Where tapping this push should go. */
export function targetPath(p: PushData): string | null {
  if (!p.alertId) return null;
  return p.kind === 'limit_reached' ? `/tracking/${p.alertId}` : `/confirm?id=${p.alertId}`;
}
