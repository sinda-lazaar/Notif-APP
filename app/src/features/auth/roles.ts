import type { Member } from '@/types/contract';

/** The role always comes from the members table (session.member), never from the phone. */
export function isResponsible(member: Pick<Member, 'role'> | null | undefined): boolean {
  return member?.role === 'responsible';
}

export type Area = 'auth' | 'member' | 'sender';

/** Which areas of the app an account may open (T38). */
export function allowedAreas(signedIn: boolean, member: Pick<Member, 'role'> | null): Area[] {
  if (!signedIn || !member) return ['auth'];
  return isResponsible(member) ? ['member', 'sender'] : ['member'];
}
