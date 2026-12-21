// Runs when a push arrives while the app is in the background or closed (T46).
// Must be loaded before the app starts (see app/index.ts).

import notifee, { EventType } from '@notifee/react-native';

import { data } from '@/features/alerts/data';
import { ANSWERS_BY_TYPE, type AlertType } from '@/types/contract';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

import { showNotification } from '@/features/notifications/display';
import { parsePushData, shouldRing } from '@/features/notifications/push-data';
import { alarm } from '@/features/notifications/alarm';
import { CONFIRM_ACTION } from '@/features/notifications/alarm-actions';
import { ringRequestFor } from '@/features/notifications/ring-request';

export async function handlePush(data: Record<string, unknown> | undefined): Promise<void> {
  const push = parsePushData(data);
  if (!push) return;
  if (shouldRing(push)) {
    // Urgent: handed to the "ring this alert" interface (T48).
    await alarm.ring(ringRequestFor(push));
    return;
  }
  await showNotification(push);
}

setBackgroundMessageHandler(getMessaging(), async (message) => {
  await handlePush(message.data);
});

/** T49: "Confirm" pressed on the ringing notification: save the first answer of the alert type, stop ringing. */
export async function quickConfirm(alertId: string, type: AlertType): Promise<void> {
  await data.answer(alertId, ANSWERS_BY_TYPE[type][0]);
  await alarm.stop(alertId);
}

// A tap opens the app; the app then reads the tapped notification (see PushHandling).
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type !== EventType.ACTION_PRESS || detail.pressAction?.id !== CONFIRM_ACTION) return;
  const alertId = detail.notification?.data?.alert_id;
  const alertType = detail.notification?.data?.type;
  if (typeof alertId !== 'string' || typeof alertType !== 'string' || !(alertType in ANSWERS_BY_TYPE)) return;
  try {
    await quickConfirm(alertId, alertType as AlertType);
  } catch {
    // Not saved (no network): the phone keeps ringing, the member can answer in the app.
  }
});
