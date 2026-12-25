// The one place screens read and write data (T35). Screens import `data`
// from "@/features/alerts/data", never Supabase directly, so switching from fake data to the
// real tables is a change here only.

import type { Answer, Member, ReceivedAlert } from '@/types/contract';

export type Unsubscribe = () => void;

export interface DataSource {
  /** "fake" or "supabase", shown on development screens. */
  readonly kind: 'fake' | 'supabase';

  /** The logged-in member, or null if the account is not a member. Throws if the server cannot be asked. */
  getMe(): Promise<Member | null>;

  /** Everyone who can receive an alert. */
  listMembers(): Promise<Member[]>;

  /** Alerts sent to the logged-in member, newest first (T39). */
  listMyAlerts(): Promise<ReceivedAlert[]>;

  /** One alert sent to the logged-in member (T40). */
  getMyAlert(alertId: string): Promise<ReceivedAlert | null>;

  /** Saves the member's answer. A refusal needs a reason (T40, T41). */
  answer(alertId: string, answer: Answer, refusalReason?: string): Promise<void>;

  /** Calls onChange whenever an alert or answer of the logged-in member changes (T39). */
  subscribeMyAlerts(onChange: () => void): Unsubscribe;
}
