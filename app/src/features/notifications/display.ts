// Shows a normal or important alert (or a limit-reached message) as an
// Android notification. Tapping it opens the right screen (T46).
import notifee, { AndroidImportance } from '@notifee/react-native';

import { CHANNEL_IDS, ensureChannels } from '@/features/notifications/channels';
import { notificationText, targetPath } from '@/features/notifications/display-text';
import type { PushData } from '@/features/notifications/push-data';

export async function showNotification(p: PushData): Promise<void> {
  await ensureChannels();
  const { title, body } = notificationText(p);
  const channel = p.kind === 'limit_reached' ? CHANNEL_IDS.important : CHANNEL_IDS[p.urgency];
  await notifee.displayNotification({
    id: p.alertId ? `${p.kind}-${p.alertId}` : undefined,
    title,
    body,
    data: { path: targetPath(p) ?? '' },
    android: {
      channelId: channel,
      importance:
        p.urgency === 'normal' && p.kind !== 'limit_reached'
          ? AndroidImportance.DEFAULT
          : AndroidImportance.HIGH,
      pressAction: { id: 'default' },
    },
  });
}
