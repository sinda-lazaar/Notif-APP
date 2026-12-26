// T48: the one small interface the app uses to ring. Screens and push
// handling never call Notifee or native alarm code directly, so an iOS
// version can be added here only. On Android, alarm.android.ts uses Notifee
// for the screen and the Kotlin module (T16, modules/alarm) for the sound.

import type { AlertType } from '@/types/contract';

export interface RingRequest {
  alertId: string;
  /** Decides which answer buttons the lock-screen alarm offers (T49). */
  type: AlertType | null;
  title: string;
  body: string;
}

export interface Alarm {
  /** Rings the phone like an alarm until stop() or the member reacts. */
  ring(request: RingRequest): Promise<void>;
  /** Same, a few seconds from now (development test button, T47). */
  ringLater(request: RingRequest, seconds: number): Promise<void>;
  /** Stops the ringing of this alert. Does nothing if it is not ringing. */
  stop(alertId: string): Promise<void>;
  /** The alerts that are ringing now. */
  ringing(): Promise<RingRequest[]>;
  /**
   * A notification was shown (Notifee "delivered" event). For an alarm made by
   * ringLater, this is the moment it starts, so the alarm sound starts here (T16).
   */
  delivered(notificationId: string): Promise<void>;
  /** The user swiped a notification away (Android 14+ allows it, even for an alarm): stops its ringing. */
  dismissed(notificationId: string): Promise<void>;
}

export const RING_PREFIX = 'ring-';