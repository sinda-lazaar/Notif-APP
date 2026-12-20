// Sender side of the data layer (Role A: T42–T44). Kept apart from
// source.ts (Role C) so the two roles do not edit the same file.

import { supabase } from '@/lib/supabase';
import type { AlertType, SentAlert, Urgency } from '@/types/contract';

import { chooseSource } from '@/features/alerts/data/choose';
import { SENT_SELECT, toSent } from '@/features/alerts/data/map-sent';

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
  /** The alerts I sent, newest first, with every recipient's answer (T44). */
  listSentAlerts(): Promise<SentAlert[]>;
  getSentAlert(alertId: string): Promise<SentAlert | null>;
  /** Calls onChange when an answer to one of my alerts changes (Realtime). */
  subscribeSent(onChange: () => void): () => void;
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
    async listSentAlerts() {
      const { data: auth } = await supabase().auth.getSession();
      const me = auth.session?.user.id;
      if (!me) return [];
      // Only my own alerts: a sender who is also a recipient can read other alerts (T24).
      const { data, error } = await supabase().from('alerts').select(SENT_SELECT).eq('sender_id', me);
      if (error) throw error;
      return toSent((data ?? []) as never);
    },
    async getSentAlert(alertId) {
      const { data: auth } = await supabase().auth.getSession();
      const me = auth.session?.user.id;
      if (!me) return null;
      const { data, error } = await supabase()
        .from('alerts')
        .select(SENT_SELECT)
        .eq('sender_id', me)
        .eq('id', alertId);
      if (error) throw error;
      return toSent((data ?? []) as never)[0] ?? null;
    },
    subscribeSent(onChange) {
      // The access rules let a sender receive the changes of their own alerts' confirmations.
      const channel = supabase()
        .channel(`sent-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'confirmations' }, () => onChange())
        .subscribe();
      return () => {
        supabase().removeChannel(channel);
      };
    },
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
    async listSentAlerts() {
      return fakeSent;
    },
    async getSentAlert(id) {
      return fakeSent.find((a) => a.id === id) ?? null;
    },
    subscribeSent() {
      return () => {};
    },
  };
}

const fakeSent: SentAlert[] = toSent([
  {
    id: 'fake-sent-a',
    sender_id: 'm-resp',
    type: 'meeting',
    urgency: 'urgent',
    body: 'Emergency meeting now.',
    reminder_limit: 3,
    created_at: new Date(Date.now() - 20 * 60_000).toISOString(),
    confirmations: [
      {
        alert_id: 'fake-sent-a',
        member_id: 'm-me',
        status: 'yes',
        refusal_reason: null,
        confirmed_at: new Date(Date.now() - 18 * 60_000).toISOString(),
        reminders_sent: 0,
        last_sent_at: null,
        limit_reached_at: null,
        member: { full_name: 'Test Member' },
      },
      {
        alert_id: 'fake-sent-a',
        member_id: 'm-other',
        status: 'not_confirmed',
        refusal_reason: null,
        confirmed_at: null,
        reminders_sent: 3,
        last_sent_at: null,
        limit_reached_at: new Date(Date.now() - 14 * 60_000).toISOString(),
        member: { full_name: 'Other Member' },
      },
    ],
  },
] as never);

export const senderData: SenderSource =
  chooseSource(__DEV__, process.env.EXPO_PUBLIC_USE_FAKE_DATA) === 'fake'
    ? createFakeSender()
    : createSupabaseSender();
