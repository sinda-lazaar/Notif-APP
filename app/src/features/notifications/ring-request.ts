import type { RingRequest } from '@/features/notifications/alarm-types';
import type { PushData } from '@/features/notifications/push-data';

/** What the alarm shows for an urgent push. */
export function ringRequestFor(p: PushData): RingRequest {
  return {
    alertId: p.alertId ?? 'test',
    type: p.type,
    title:
      p.kind === 'reminder'
        ? `Urgent, reminder ${p.reminderCount}${p.senderName ? `: ${p.senderName}` : ''}`
        : p.senderName
          ? `Urgent alert from ${p.senderName}`
          : 'Urgent alert',
    body: p.body,
  };
}
