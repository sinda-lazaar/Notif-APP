// Real data source on the Supabase tables. Each screen task switches its part
// from fake to real here (T39, T40, T41) before it is closed.

import type { Member } from '@/types/contract';

import { supabase } from '@/lib/supabase';

import type { DataSource } from '@/features/alerts/data/source';

const notYet = (what: string) => () => {
  throw new Error(`${what} is not connected to Supabase yet`);
};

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
    listMyAlerts: notYet('listMyAlerts'),
    getMyAlert: notYet('getMyAlert'),
    answer: notYet('answer'),
    subscribeMyAlerts: notYet('subscribeMyAlerts'),
  };
}
