// Real data source on the Supabase tables. Each screen task switches its part
// from fake to real here (T39, T40, T41) before it is closed.

import type { Member } from '@/types/contract';

import { retryUntilDone } from '@/lib/retry';
import { supabase } from '@/lib/supabase';

import { type ConfirmationWithAlert, RECEIVED_SELECT, toReceived } from '@/features/alerts/data/map-received';
import type { DataSource } from '@/features/alerts/data/source';

/** The lists show the latest alerts only. */
export const LIST_LIMIT = 100;

export async function myId(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Not logged in');
  return id;
}

/** Calls onChange when a confirmation changes, and at each (re)connection: changes missed meanwhile are not sent again. */
export function liveConfirmations(only: (myId: string) => { filter?: string }, onChange: () => void): () => void {
  let channel: ReturnType<ReturnType<typeof supabase>['channel']> | null = null;
  let stopped = false;
  // After a start without a network there is no session yet: try again.
  const stopTrying = retryUntilDone(async () => {
    const id = await myId();
    if (stopped) return;
    // Unique name: channel(name) returns an already-subscribed channel when two screens share a name.
    channel = supabase()
      .channel(`confirmations-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'confirmations', ...only(id) }, () => onChange())
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') onChange();
      });
  });
  return () => {
    stopped = true;
    stopTrying();
    if (channel) supabase().removeChannel(channel);
  };
}

export function createSupabaseSource(): DataSource {
  return {
    kind: 'supabase',
    async getMe() {
      const { data, error } = await supabase()
        .from('members')
        .select('id, full_name, role, created_at')
        .eq('id', await myId())
        .maybeSingle();
      if (error) throw error;
      return (data as Member | null) ?? null;
    },
    async listMembers() {
      const { data, error } = await supabase()
        .from('members')
        .select('id, full_name, role, created_at')
        .order('full_name');
      if (error) throw error;
      return (data ?? []) as Member[];
    },
    async listMyAlerts() {
      const { data, error } = await supabase()
        .from('confirmations')
        .select(RECEIVED_SELECT)
        .eq('member_id', await myId())
        .order('last_sent_at', { ascending: false })
        .limit(LIST_LIMIT);
      if (error) throw error;
      return toReceived((data ?? []) as unknown as ConfirmationWithAlert[]);
    },
    async getMyAlert(alertId) {
      const { data, error } = await supabase()
        .from('confirmations')
        .select(RECEIVED_SELECT)
        .eq('member_id', await myId())
        .eq('alert_id', alertId);
      if (error) throw error;
      return toReceived((data ?? []) as unknown as ConfirmationWithAlert[])[0] ?? null;
    },
    async answer(alertId, answer, refusalReason) {
      if (answer === 'refused' && !refusalReason?.trim()) throw new Error('A refusal needs a reason.');
      const { data, error } = await supabase()
        .from('confirmations')
        .update({ status: answer, refusal_reason: answer === 'refused' ? refusalReason!.trim() : null })
        .eq('alert_id', alertId)
        .eq('member_id', await myId())
        .select('alert_id');
      if (error) throw error;
      if (!data || data.length === 0) throw new Error('Answer not saved.');
    },
    // New alerts arrive as new confirmation rows; answers as updates.
    // Realtime applies the access rules, so only my rows come through.
    subscribeMyAlerts: (onChange) => liveConfirmations((id) => ({ filter: `member_id=eq.${id}` }), onChange),
  };
}
