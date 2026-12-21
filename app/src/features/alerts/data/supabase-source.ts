// Real data source on the Supabase tables. Each screen task switches its part
// from fake to real here (T39, T40, T41) before it is closed.

import type { Member } from '@/types/contract';

import { supabase } from '@/lib/supabase';

import { type ConfirmationWithAlert, RECEIVED_SELECT, toReceived } from '@/features/alerts/data/map-received';
import type { DataSource } from '@/features/alerts/data/source';

async function myId(): Promise<string> {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('Not logged in');
  return id;
}

export function createSupabaseSource(): DataSource {
  return {
    kind: 'supabase',
    async getMe() {
      const { data: auth } = await supabase().auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await supabase()
        .from('members')
        .select('id, full_name, role, created_at')
        .eq('id', auth.user.id)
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
        .eq('member_id', await myId());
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
    subscribeMyAlerts(onChange) {
      // New alerts arrive as new confirmation rows; answers as updates.
      // Realtime applies the access rules, so only my rows come through.
      let channel: ReturnType<ReturnType<typeof supabase>['channel']> | null = null;
      let stopped = false;
      myId().then((id) => {
        if (stopped) return;
        channel = supabase()
          .channel(`my-alerts-${id}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'confirmations', filter: `member_id=eq.${id}` },
            () => onChange(),
          )
          .subscribe();
      });
      return () => {
        stopped = true;
        if (channel) supabase().removeChannel(channel);
      };
    },
  };
}
