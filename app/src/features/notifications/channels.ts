// Android notification channels, one per urgency (data contract, T29).
import notifee, { AndroidImportance } from '@notifee/react-native';

import type { Urgency } from '@/types/contract';

export const CHANNEL_IDS: Record<Urgency, string> = {
  normal: 'alerts-normal',
  important: 'alerts-important',
  // Only vibrates: the alarm sound comes from the Kotlin module (T16). A new id
  // because Android never changes the sound of an existing channel.
  urgent: 'alerts-urgent-ring',
};

/** Urgent channels of earlier versions, with their own sound. Deleted from the phone (alarm.android.ts). */
export const OLD_URGENT_CHANNEL_IDS = ['alerts-urgent', 'alerts-urgent-alarm'];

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