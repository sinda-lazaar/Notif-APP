// Real data source on the Supabase tables. Each screen task switches its part
// from fake to real here (T39, T40, T41) before it is closed.

import type { DataSource } from '@/features/alerts/data/source';

const notYet = (what: string) => () => {
  throw new Error(`${what} is not connected to Supabase yet`);
};

export function createSupabaseSource(): DataSource {
  return {
    kind: 'supabase',
    getMe: notYet('getMe'),
    listMembers: notYet('listMembers'),
    listMyAlerts: notYet('listMyAlerts'),
    getMyAlert: notYet('getMyAlert'),
    answer: notYet('answer'),
    subscribeMyAlerts: notYet('subscribeMyAlerts'),
  };
}
