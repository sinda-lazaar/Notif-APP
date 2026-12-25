// Turns a confirmations row with its embedded alert into a ReceivedAlert.
import type { ReceivedAlert } from '@/types/contract';

export interface ConfirmationWithAlert {
  status: ReceivedAlert['my_status'];
  refusal_reason: string | null;
  confirmed_at: string | null;
  alert: {
    id: string;
    sender_id: string | null;
    type: ReceivedAlert['type'];
    urgency: ReceivedAlert['urgency'];
    body: string;
    reminder_limit: number;
    created_at: string;
    sender: { full_name: string } | null;
  } | null;
}

export const RECEIVED_SELECT =
  'status, refusal_reason, confirmed_at, ' +
  'alert:alerts(id, sender_id, type, urgency, body, reminder_limit, created_at, ' +
  'sender:members!alerts_sender_id_fkey(full_name))';

export function toReceived(rows: ConfirmationWithAlert[]): ReceivedAlert[] {
  return rows
    .filter((r) => r.alert)
    .map((r) => {
      const { sender, ...alert } = r.alert!;
      return {
        ...alert,
        sender_name: sender?.full_name ?? 'Unknown',
        my_status: r.status,
        my_refusal_reason: r.refusal_reason,
        my_confirmed_at: r.confirmed_at,
      };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
