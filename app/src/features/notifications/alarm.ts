// Default (non-Android) implementation: no alarm yet. iOS comes later.
// Metro picks alarm.android.ts on Android.
import type { Alarm } from '@/features/notifications/alarm-types';

export const alarm: Alarm = {
  ring: async () => {},
  ringLater: async () => {},
  stop: async () => {},
  ringing: async () => [],
  delivered: async () => {},
  dismissed: async () => {},
};

export type { Alarm, RingRequest } from '@/features/notifications/alarm-types';