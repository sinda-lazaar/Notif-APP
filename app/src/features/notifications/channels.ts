// Android notification channels, one per urgency (data contract, T29).
import notifee, { AndroidImportance, AndroidVisibility } from '@notifee/react-native';

import type { Urgency } from '@/types/contract';

export const CHANNEL_IDS: Record<Urgency, string> = {
  normal: 'alerts-normal',
  important: 'alerts-important',
  urgent: 'alerts-urgent',
};

let created = false;

/** Creates the channels once. Safe to call many times, even from the background. */
export async function ensureChannels(): Promise<void> {
  if (created) return;
  await notifee.createChannel({
    id: CHANNEL_IDS.normal,
    name: 'Normal alerts',
    importance: AndroidImportance.DEFAULT,
    sound: 'default',
  });
  await notifee.createChannel({
    id: CHANNEL_IDS.important,
    name: 'Important alerts',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibration: true,
    vibrationPattern: [300, 500, 300, 500],
  });
  await notifee.createChannel({
    id: CHANNEL_IDS.urgent,
    name: 'Urgent alerts (alarm)',
    description: 'Rings like an alarm until you answer.',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
    vibrationPattern: [500, 1000, 500, 1000],
    bypassDnd: true,
  });
  created = true;
}
