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
import { CHANNEL_IDS, ensureChannels } from '@/features/notifications/channels';

function ringNotification(r: RingRequest): Notification {
  return {
    id: RING_PREFIX + r.alertId,
    title: r.title,
    body: r.body,
    data: { path: `/confirm?id=${r.alertId}`, alert_id: r.alertId },
    android: {
      channelId: CHANNEL_IDS.urgent,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      loopSound: true,
      ongoing: true,
      autoCancel: false,
      fullScreenAction: { id: 'default' },
      pressAction: { id: 'default' },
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
      .map((n) => n.id ?? n.notification.id ?? '')
      .filter((id) => id.startsWith(RING_PREFIX))
      .map((id) => id.slice(RING_PREFIX.length));
  },
};

export type { Alarm, RingRequest } from '@/features/notifications/alarm-types';
