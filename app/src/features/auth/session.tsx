// Who is logged in (T36). The Supabase session is kept in AsyncStorage, so it
// survives closing and reopening the app.

import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { data } from '@/features/alerts/data';
import type { Member } from '@/types/contract';

import { removeDeviceToken } from '@/features/notifications/device-token';

import { joinErrorMessage } from '@/features/auth/join-errors';
import { supabase } from '@/lib/supabase';

interface SessionState {
  /** true until the stored session has been read. */
  loading: boolean;
  /** Logged in (in fake-data mode, always true). */
  signedIn: boolean;
  userId: string | null;
  /** The member row of the logged-in account; null if it has not joined yet. */
  member: Member | null;
  /** Re-reads the member row, for example after joining. */
  refreshMember(): Promise<void>;
  /**
   * T37: join with an invitation code. Creates the account first if needed
   * (email + password), then uses the code. Returns a message on failure.
   */
  joinWithCode(input: {
    code: string;
    fullName: string;
    email?: string;
    password?: string;
  }): Promise<string | null>;
  signIn(email: string, password: string): Promise<{ error: { message?: string; status?: number } | null }>;
  signOut(): Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const fake = data.kind === 'fake';
  const [session, setSession] = useState<Session | null>(null);
  const [fakeSignedIn, setFakeSignedIn] = useState(true);
  const [loading, setLoading] = useState(!fake);
  const [member, setMember] = useState<Member | null>(null);
  const [memberLoading, setMemberLoading] = useState(true);
  const signedIn = fake ? fakeSignedIn : !!session;
  const userId = fake ? (fakeSignedIn ? 'm-me' : null) : (session?.user.id ?? null);

  useEffect(() => {
    if (fake) return;
    const auth = supabase().auth;
    auth.getSession().then(({ data: d }) => {
      setSession(d.session);
      setLoading(false);
    });
    const { data: sub } = auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [fake]);

  const refreshMember = useCallback(async () => {
    if (!signedIn) {
      setMember(null);
      setMemberLoading(false);
      return;
    }
    setMemberLoading(true);
    try {
      setMember(await data.getMe());
    } catch {
      setMember(null);
    } finally {
      setMemberLoading(false);
    }
  }, [signedIn, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    refreshMember();
  }, [refreshMember]);

  async function joinWithCode(input: { code: string; fullName: string; email?: string; password?: string }) {
    if (fake) {
      setFakeSignedIn(true);
      return null;
    }
    const auth = supabase().auth;
    if (!session) {
      if (!input.email || !input.password) return 'Enter an email and a password.';
      const up = await auth.signUp({ email: input.email.trim(), password: input.password });
      if (up.error && /already registered/i.test(up.error.message)) {
        const inRes = await auth.signInWithPassword({ email: input.email.trim(), password: input.password });
        if (inRes.error) return 'This email already has an account. Log in with its password.';
      } else if (up.error) {
        return joinErrorMessage(up.error);
      } else if (!up.data.session) {
        return 'Your account was created. Confirm your email with the link we sent, then log in and enter the code again.';
      }
    }
    const { error } = await supabase().rpc('join_with_code', {
      p_code: input.code.trim(),
      p_full_name: input.fullName.trim(),
    });
    if (error && !error.message.includes('already_member')) return joinErrorMessage(error);
    await refreshMember();
    return null;
  }

  const common = { signedIn, userId, member, refreshMember, joinWithCode };

  const value: SessionState = fake
    ? {
        ...common,
        loading: memberLoading,
        signIn: async () => {
          setFakeSignedIn(true);
          return { error: null };
        },
        signOut: async () => setFakeSignedIn(false),
      }
    : {
        ...common,
        loading: loading || memberLoading,
        signIn: async (email, password) => {
          const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
          return { error };
        },
        signOut: async () => {
          // T45 (Role D): unregister this phone first, while still logged in.
          await removeDeviceToken();
          await supabase().auth.signOut();
        },
      };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
