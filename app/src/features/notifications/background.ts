// Runs when a push arrives while the app is in the background or closed (T46).
// Must be loaded before the app starts (see app/index.ts).

import notifee, { type Event, EventType } from '@notifee/react-native';

import { data } from '@/features/alerts/data';
import { memberStore } from '@/features/auth/member-store';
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
  // Logged out without a network: the server still knows this phone. Nobody could stop the ringing.
  if (!(await memberStore.read())) return;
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

/** T49: quick answer pressed on the ringing notification: save the first answer of the alert type, stop ringing. */
async function quickConfirm(alertId: string, type: AlertType): Promise<void> {
  await data.answer(alertId, ANSWERS_BY_TYPE[type][0]);
  await alarm.stop(alertId);
}

/**
 * Saves the answer if this event is the quick answer button. Notifee sends the
 * event to the background or to the open app, so both call this. Returns true if saved.
 */
export async function answerFromNotification({ type, detail }: Event): Promise<boolean> {
  if (type !== EventType.ACTION_PRESS || detail.pressAction?.id !== CONFIRM_ACTION) return false;
  const alertId = detail.notification?.data?.alert_id;
  const alertType = detail.notification?.data?.type;
  if (typeof alertId !== 'string' || typeof alertType !== 'string' || !(alertType in ANSWERS_BY_TYPE)) return false;
  try {
    await quickConfirm(alertId, alertType as AlertType);
    return true;
  } catch {
    // Not saved (no network): the phone keeps ringing, the member can answer in the app.
    return false;
  }
}

let onTap: ((path: unknown) => void) | null = null;

/** The open app says how to open the screen of a tapped notification. Returns a remove function. */
export function setTapHandler(handler: (path: unknown) => void): () => void {
  onTap = handler;
  return () => {
    // A restarted screen sets its handler before the old screen removes its own.
    if (onTap === handler) onTap = null;
  };
}

notifee.onBackgroundEvent(async (event) => {
  // App in the background: Notifee reports the tap only here. App closed: there is no
  // handler yet, PushHandling reads the tapped notification when it starts.
  if (event.type === EventType.PRESS) onTap?.(event.detail.notification?.data?.path);
  // T16: an alarm made by ringLater is now shown: start its sound.
  if (event.type === EventType.DELIVERED) await alarm.delivered(event.detail.notification?.id ?? '');
  if (event.type === EventType.DISMISSED) await alarm.dismissed(event.detail.notification?.id ?? '');
  await answerFromNotification(event);
});