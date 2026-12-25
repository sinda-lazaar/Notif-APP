// Who is logged in (T36). The Supabase session is kept in AsyncStorage, so it
// survives closing and reopening the app.

import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { data } from '@/features/alerts/data';
import type { Member } from '@/types/contract';

import { removeDeviceToken } from '@/features/notifications/device-token';

import { joinErrorMessage } from '@/features/auth/join-errors';
import { loadMember } from '@/features/auth/load-member';
import { memberStore } from '@/features/auth/member-store';
import { supabase } from '@/lib/supabase';

interface SessionState {
  /** true until the stored session has been read. */
  loading: boolean;
  /** Logged in (in fake-data mode, always true). */
  signedIn: boolean;
  /** The member row of the logged-in account; null if it has not joined yet. */
  member: Member | null;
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
  // Logged in at the last use, and the session is not renewed yet (no network, or still trying).
  const [restored, setRestored] = useState(false);
  const latestLoad = useRef(0);
  const signedIn = fake ? fakeSignedIn : !!session || restored;
  const userId = fake ? (fakeSignedIn ? 'm-me' : null) : (session?.user.id ?? null);

  useEffect(() => {
    if (fake) return;
    const auth = supabase().auth;
    (async () => {
      // First the saved member: without a network, renewing the session can take
      // 30 seconds and then fail, and an alarm may be ringing.
      const saved = await memberStore.read();
      if (saved) {
        setMember(saved);
        setRestored(true);
      }
      const { data: d, error } = await auth.getSession();
      if (d.session) setSession(d.session);
      else if (!isAuthRetryableFetchError(error)) setRestored(false);
      setLoading(false);
    })();
    const { data: sub } = auth.onAuthStateChange((event, s) => {
      // INITIAL_SESSION is also null when there is only no network: getSession above handles the start.
      if (event === 'INITIAL_SESSION') return;
      setSession(s);
      if (event === 'SIGNED_OUT') {
        setRestored(false);
        memberStore.write(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [fake]);

  const refreshMember = useCallback(async (id: string | null) => {
    const run = ++latestLoad.current;
    const me = await loadMember(data.getMe, memberStore, id);
    // A newer load (after joining) or a logout wins over this one.
    if (run === latestLoad.current) {
      setMember(me);
      setMemberLoading(false);
    }
    return me;
  }, []);

  useEffect(() => {
    if (!signedIn) {
      latestLoad.current++;
      // One extra render, no loop.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMember(null);
      setMemberLoading(false);
      return;
    }
    setMemberLoading(true);
    refreshMember(userId);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && refreshMember(userId));
    return () => sub.remove();
  }, [signedIn, userId, refreshMember]);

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
    const { data: d } = await auth.getSession();
    const me = await refreshMember(d.session?.user.id ?? null);
    return me ? null : 'You joined, but your account could not be loaded. Check your connection and try again.';
  }

  const common = { signedIn, member, joinWithCode };

  const value: SessionState = fake
    ? {
        ...common,
        loading: memberLoading && !member,
        signIn: async () => {
          setFakeSignedIn(true);
          return { error: null };
        },
        signOut: async () => setFakeSignedIn(false),
      }
    : {
        ...common,
        // A known member is shown at once and checked again behind the screen.
        loading: (loading || memberLoading) && !member,
        signIn: async (email, password) => {
          const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
          return { error };
        },
        signOut: async () => {
          // T45 (Role D): unregister this phone first, while still logged in.
          await removeDeviceToken();
          // 'local': also works without a network. The default scope then keeps the session.
          await supabase().auth.signOut({ scope: 'local' });
        },
      };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
