// Sender side of the data layer (Role A: T42–T44). Kept apart from
// source.ts (Role C) so the two roles do not edit the same file.

import { supabase } from '@/lib/supabase';
import type { AlertType, Urgency } from '@/types/contract';

import { chooseSource } from '@/features/alerts/data/choose';

export interface NewAlert {
  type: AlertType;
  urgency: Urgency;
  body: string;
  recipientIds: string[];
}

export type SendResult =
  | { ok: true; alertId: string }
  | { ok: false; reason: 'urgent_not_allowed' | 'not_saved' }
  | { ok: false; reason: 'not_delivered'; alertId: string };

export interface SenderSource {
  /** Creates the alert (access rules apply, T26) and triggers the push (T28). */
  sendAlert(alert: NewAlert): Promise<SendResult>;
  /** Tries the delivery again for an alert that was saved but not delivered. */
  retryDelivery(alertId: string, recipientIds: string[]): Promise<SendResult>;
}

function createSupabaseSender(): SenderSource {
  async function deliver(alertId: string, recipientIds: string[]): Promise<SendResult> {
    const { error } = await supabase().functions.invoke('send-alert', {
      body: { alert_id: alertId, recipient_ids: recipientIds },
    });
    return error ? { ok: false, reason: 'not_delivered', alertId } : { ok: true, alertId };
  }
  return {
    async sendAlert(a) {
      const { data, error } = await supabase()
        .from('alerts')
        .insert({ type: a.type, urgency: a.urgency, body: a.body.trim() })
        .select('id')
        .single();
      if (error) {
        // 42501: refused by the access rules (only responsibles send urgent alerts).
        return { ok: false, reason: error.code === '42501' ? 'urgent_not_allowed' : 'not_saved' };
      }
      return deliver(data.id as string, a.recipientIds);
    },
    retryDelivery: deliver,
  };
}

function createFakeSender(): SenderSource {
  let n = 0;
  return {
    async sendAlert() {
      await new Promise((r) => setTimeout(r, 300));
      return { ok: true, alertId: `fake-sent-${++n}` };
    },
    async retryDelivery(alertId) {
      return { ok: true, alertId };
    },
  };
}

export const senderData: SenderSource =
  chooseSource(__DEV__, process.env.EXPO_PUBLIC_USE_FAKE_DATA) === 'fake'
    ? createFakeSender()
    : createSupabaseSender();
