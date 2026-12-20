// Android implementation of the "ring this alert" interface (T48).
// Approach from the T15 spike: Notifee insistent notification, category
// ALARM, full screen over the lock screen. If T18 chooses the Kotlin module
// (T16) instead, only this file changes.

import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  type Notification,
  TriggerType,
} from '@notifee/react-native';

import { type Alarm, RING_PREFIX, type RingRequest } from '@/features/notifications/alarm-types';
import type { AlertType } from '@/types/contract';

import { CHANNEL_IDS, ensureChannels } from '@/features/notifications/channels';

import { CONFIRM_ACTION } from '@/features/notifications/alarm-actions';

function ringNotification(r: RingRequest): Notification {
  return {
    id: RING_PREFIX + r.alertId,
    title: r.title,
    body: r.body,
    data: { path: `/ring/${r.alertId}`, alert_id: r.alertId, type: r.type ?? '' },
    android: {
      channelId: CHANNEL_IDS.urgent,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      loopSound: true,
      ongoing: true,
      autoCancel: false,
      // Opens the app over the lock screen (MainActivity has showWhenLocked,
      // see plugins/with-show-over-lock-screen.js); the app then shows /ring/[id].
      fullScreenAction: { id: 'default' },
      pressAction: { id: 'default' },
      // Quick answer straight from the notification, handled in background.ts.
      actions: r.type ? [{ title: 'Confirm', pressAction: { id: CONFIRM_ACTION } }] : [],
    },
  };
}

export const alarm: Alarm = {
  async ring(r) {
    await ensureChannels();
    await notifee.displayNotification(ringNotification(r));
  },
  async ringLater(r, seconds) {
    await ensureChannels();
    if (seconds <= 0) return alarm.ring(r);
    await notifee.createTriggerNotification(ringNotification(r), {
      type: TriggerType.TIMESTAMP,
      timestamp: Date.now() + seconds * 1000,
    });
  },
  async stop(alertId) {
    await notifee.cancelNotification(RING_PREFIX + alertId);
  },
  async ringing() {
    const shown = await notifee.getDisplayedNotifications();
    return shown
      .filter((n) => (n.id ?? n.notification.id ?? '').startsWith(RING_PREFIX))
      .map((n) => ({
        alertId: (n.id ?? n.notification.id ?? '').slice(RING_PREFIX.length),
        type: ((n.notification.data?.type as string) || null) as AlertType | null,
        title: n.notification.title ?? 'Urgent alert',
        body: n.notification.body ?? '',
      }));
  },
};

export type { Alarm, RingRequest } from '@/features/notifications/alarm-types';
