// Runs when a push arrives while the app is in the background or closed.
// Must be loaded before the app starts (see app/index.ts).

import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

import { parsePushData, shouldRing } from '@/features/notifications/push-data';
import { ringSpike } from '@/features/notifications/ring-spike';

setBackgroundMessageHandler(getMessaging(), async (message) => {
  const push = parsePushData(message.data);
  if (!push) return;
  if (shouldRing(push)) {
    await ringSpike({
      id: push.alertId ?? 'test',
      title: push.senderName ? `Urgent alert from ${push.senderName}` : 'Urgent alert',
      body: push.body,
    });
  }
});
