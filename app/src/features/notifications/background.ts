// Runs when a push arrives while the app is in the background or closed (T46).
// Must be loaded before the app starts (see app/index.ts).

import notifee, { EventType } from '@notifee/react-native';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

import { showNotification } from '@/features/notifications/display';
import { parsePushData, shouldRing } from '@/features/notifications/push-data';
import { ringSpike } from '@/features/notifications/ring-spike';

export async function handlePush(data: Record<string, unknown> | undefined): Promise<void> {
  const push = parsePushData(data);
  if (!push) return;
  if (shouldRing(push)) {
    // Urgent: handed to the alarm (T48 replaces this with the "ring this alert" interface).
    await ringSpike({
      id: push.alertId ?? 'test',
      title: push.senderName ? `Urgent alert from ${push.senderName}` : 'Urgent alert',
      body: push.body,
    });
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
