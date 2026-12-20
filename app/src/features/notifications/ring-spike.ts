// T15 spike: ring a locked phone with the app closed, using a notification
// library (Notifee). Android "insistent" notification: the sound repeats until
// the user reacts, shown full screen over the lock screen.
// The result of the spike is written in docs/ALARM_SPIKE.md and decided in T18.

import notifee, {
  AndroidCategory,
  AndroidImportance,
  AndroidVisibility,
  type Notification,
  TriggerType,
} from '@notifee/react-native';

import { CHANNEL_IDS, ensureChannels } from '@/features/notifications/channels';

function ringNotification(input: { id: string; title: string; body: string }): Notification {
  return {
    id: `ring-${input.id}`,
    title: input.title,
    body: input.body,
    android: {
      channelId: CHANNEL_IDS.urgent,
      category: AndroidCategory.ALARM,
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
      loopSound: true,
      ongoing: true,
      autoCancel: false,
      fullScreenAction: { id: 'default' },
      pressAction: { id: 'default' },
    },
  };
}

export async function ringSpike(input: { id: string; title: string; body: string }): Promise<void> {
  await ensureChannels();
  await notifee.displayNotification(ringNotification(input));
}

/** T47: the same ring, a few seconds from now, so the tester can lock the phone first. */
export async function ringSpikeLater(input: { id: string; title: string; body: string }, seconds: number) {
  await ensureChannels();
  if (seconds <= 0) return ringSpike(input);
  await notifee.createTriggerNotification(ringNotification(input), {
    type: TriggerType.TIMESTAMP,
    timestamp: Date.now() + seconds * 1000,
  });
}

export async function stopSpike(id: string): Promise<void> {
  await notifee.cancelNotification(`ring-${id}`);
}
