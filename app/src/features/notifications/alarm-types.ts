// T48: the one small interface the app uses to ring. Screens and push
// handling never call Notifee or native alarm code directly, so an iOS
// version (or the Kotlin module, if T18 chooses it) can be added here only.

export interface RingRequest {
  alertId: string;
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
  /** Alert ids that are ringing now. */
  ringing(): Promise<string[]>;
}

export const RING_PREFIX = 'ring-';
