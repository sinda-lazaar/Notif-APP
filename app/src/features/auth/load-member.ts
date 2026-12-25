// Who the member is, also without a network. No React Native imports, so it can be tested in Node.
import type { Member } from '@/types/contract';

export interface MemberStore {
  read(): Promise<Member | null>;
  write(member: Member | null): Promise<void>;
}

/**
 * The member row of the logged-in account. When it cannot be loaded, the one
 * saved on this phone: a network error does not mean "not a member".
 * userId is null while the session is being renewed.
 */
export async function loadMember(
  getMe: () => Promise<Member | null>,
  store: MemberStore,
  userId: string | null,
): Promise<Member | null> {
  let me: Member | null;
  try {
    me = await getMe();
  } catch {
    const saved = await store.read();
    return saved && (!userId || saved.id === userId) ? saved : null;
  }
  await store.write(me);
  return me;
}
