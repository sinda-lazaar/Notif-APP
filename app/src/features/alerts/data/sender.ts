// Sender side of the data layer (Role A: T42–T44). Kept apart from
// source.ts (Role C) so the two roles do not edit the same file.

import { supabase } from '@/lib/supabase';
import type { Delivery } from '@/features/alerts/delivery';
import type { AlertType, SentAlert, Urgency } from '@/types/contract';

import { SENT_SELECT, toSent } from '@/features/alerts/data/map-sent';
import { LIST_LIMIT, liveConfirmations, myId } from '@/features/alerts/data/supabase-source';

export interface NewAlert {
  type: AlertType;
  urgency: Urgency;
  body: string;
  recipientIds: string[];
}

export type SendResult =
  | { ok: true; alertId: string; delivery: Delivery }
  | { ok: false; reason: 'urgent_not_allowed' | 'not_saved' }
  | { ok: false; reason: 'not_delivered'; alertId: string };

async function deliver(alertId: string, recipientIds: string[]): Promise<SendResult> {
  const { data, error } = await supabase().functions.invoke<Delivery>('send-alert', {
    body: { alert_id: alertId, recipient_ids: recipientIds },
  });
  return error || !data
    ? { ok: false, reason: 'not_delivered', alertId }
    : { ok: true, alertId, delivery: data };
}

export const senderData = {
  /** Saves the alert with its recipients (access rules apply, T26), then triggers the push (T28). */
  async sendAlert(a: NewAlert): Promise<SendResult> {
    const { data, error } = await supabase().rpc('create_alert', {
      p_type: a.type,
      p_urgency: a.urgency,
      p_body: a.body,
      p_recipient_ids: a.recipientIds,
    });
    if (error) {
      // 42501: refused by the access rules (only responsibles send urgent alerts).
      return { ok: false, reason: error.code === '42501' ? 'urgent_not_allowed' : 'not_saved' };
    }
    return deliver(data as string, a.recipientIds);
  },
  /** Tries the delivery again for an alert that was saved but not delivered. */
  retryDelivery: deliver,
  /** The alerts I sent, newest first, with every recipient's answer (T44). */
  async listSentAlerts(): Promise<SentAlert[]> {
    // Only my own alerts: a sender who is also a recipient can read other alerts (T24).
    const { data, error } = await supabase()
      .from('alerts')
      .select(SENT_SELECT)
      .eq('sender_id', await myId())
      .order('created_at', { ascending: false })
      .limit(LIST_LIMIT);
    if (error) throw error;
    return toSent((data ?? []) as never);
  },
  async getSentAlert(alertId: string): Promise<SentAlert | null> {
    const { data, error } = await supabase()
      .from('alerts')
      .select(SENT_SELECT)
      .eq('sender_id', await myId())
      .eq('id', alertId);
    if (error) throw error;
    return toSent((data ?? []) as never)[0] ?? null;
  },
  /**
   * Calls onChange when an answer to one of my alerts changes (Realtime). The access rules let
   * a sender receive the changes of their own alerts' confirmations.
   */
  subscribeSent: (onChange: () => void) => liveConfirmations(() => ({}), onChange),
};
