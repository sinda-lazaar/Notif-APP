// Android implementation of the "ring this alert" interface (T48).
// T15: Notifee insistent notification, category ALARM, full screen over the
// lock screen, quick answer button.
// T16 (modules/alarm, Kotlin): the alarm sound on the alarm stream, so the
// phone also rings in mute mode; the urgent channel itself only vibrates;
// the app shows over the lock screen only while an alert rings.

import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  type Notification,
  TriggerType,
} from '@notifee/react-native';
import { requireNativeModule } from 'expo';

import { type Alarm, RING_PREFIX, type RingRequest } from '@/features/notifications/alarm-types';
import { ANSWERS_BY_TYPE, type AlertType, STATUS_LABELS } from '@/types/contract';

import { CHANNEL_IDS, OLD_URGENT_CHANNEL_IDS } from '@/features/notifications/channels';

import { CONFIRM_ACTION } from '@/features/notifications/alarm-actions';

/** app/modules/alarm (Kotlin). A build made before it existed fails here: rebuild the app. */
const native = requireNativeModule<{
  createAlarmChannel(id: string, name: string, description: string): Promise<void>;
  setShowOverLockScreen(show: boolean): Promise<void>;
  startSound(): Promise<boolean>;
  stopSound(): Promise<void>;
}>('AlertAlarm');

async function prepare(): Promise<void> {
  await native.createAlarmChannel(
    CHANNEL_IDS.urgent,
    'Urgent alerts (alarm)',
    'Rings like an alarm until you answer, also on a silent phone.',
  );
  for (const old of OLD_URGENT_CHANNEL_IDS) await notifee.deleteChannel(old);
  // Before the notification: an app that is already running opens right after it.
  await native.setShowOverLockScreen(true);
}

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
      // Opens the app over the lock screen (allowed only while ringing, see
      // modules/alarm); the app then shows /ring/[id].
      fullScreenAction: { id: 'default' },
      pressAction: { id: 'default' },
      // Quick answer straight from the notification, handled in background.ts.
      actions: r.type ? [{ title: STATUS_LABELS[ANSWERS_BY_TYPE[r.type][0]], pressAction: { id: CONFIRM_ACTION } }] : [],
    },
  };
}

export const alarm: Alarm = {
  async ring(r) {
    await prepare();
    await notifee.displayNotification(ringNotification(r));
    await native.startSound();
  },
  async ringLater(r, seconds) {
    if (seconds <= 0) return alarm.ring(r);
    await prepare();
    await notifee.createTriggerNotification(ringNotification(r), {
      type: TriggerType.TIMESTAMP,
      timestamp: Date.now() + seconds * 1000,
    });
  },
  async stop(alertId) {
    await notifee.cancelNotification(RING_PREFIX + alertId);
    // Android can still list the one just cancelled.
    const others = (await alarm.ringing()).filter((r) => r.alertId !== alertId);
    if (others.length === 0) {
      await native.stopSound();
      await native.setShowOverLockScreen(false);
    }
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
  async delivered(notificationId) {
    if (notificationId.startsWith(RING_PREFIX)) await native.startSound();
  },
  async dismissed(notificationId) {
    if (notificationId.startsWith(RING_PREFIX)) await alarm.stop(notificationId.slice(RING_PREFIX.length));
  },
};

export type { Alarm, RingRequest } from '@/features/notifications/alarm-types';