import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MemberStore } from '@/features/auth/load-member';
import type { Member } from '@/types/contract';

const KEY = 'alert-app.member';

/** The last known member of this phone. Removed at logout. */
export const memberStore: MemberStore = {
  async read() {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Member) : null;
    } catch {
      return null; // Unreadable: the same as nothing saved. The server is asked anyway.
    }
  },
  async write(member) {
    if (member) await AsyncStorage.setItem(KEY, JSON.stringify(member));
    else await AsyncStorage.removeItem(KEY);
  },
};
