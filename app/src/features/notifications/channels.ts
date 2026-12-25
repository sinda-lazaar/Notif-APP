// Android notification channels, one per urgency (data contract, T29).
import notifee, { AndroidImportance } from '@notifee/react-native';

import type { Urgency } from '@/types/contract';

export const CHANNEL_IDS: Record<Urgency, string> = {
  normal: 'alerts-normal',
  important: 'alerts-important',
  // Not 'alerts-urgent': that one had notification sound, and Android never
  // changes the sound of an existing channel.
  urgent: 'alerts-urgent-alarm',
};

let created = false;

/** Creates the normal and important channels once (urgent: see alarm.android.ts). Safe to call many times, even from the background. */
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
  created = true;
}
