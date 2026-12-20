// Runs when a push arrives while the app is in the background or closed (T46).
// Must be loaded before the app starts (see app/index.ts).

import notifee, { EventType } from '@notifee/react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

import { showNotification } from '@/features/notifications/display';
import { parsePushData, shouldRing } from '@/features/notifications/push-data';
import { alarm } from '@/features/notifications/alarm';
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

// Notifee needs a background event handler. A tap opens the app; the app then
// reads the tapped notification (see PushHandling).
notifee.onBackgroundEvent(async ({ type }) => {
  if (type === EventType.PRESS) return;
});
