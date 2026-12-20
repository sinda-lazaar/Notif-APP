// Who is logged in (T36). The Supabase session is kept in AsyncStorage, so it
// survives closing and reopening the app.

import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { data } from '@/features/alerts/data';

import { supabase } from '@/lib/supabase';

interface SessionState {
  /** true until the stored session has been read. */
  loading: boolean;
  /** Logged in (in fake-data mode, always true). */
  signedIn: boolean;
  userId: string | null;
  signIn(email: string, password: string): Promise<{ error: { message?: string; status?: number } | null }>;
  signOut(): Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const fake = data.kind === 'fake';
  const [session, setSession] = useState<Session | null>(null);
  const [fakeSignedIn, setFakeSignedIn] = useState(true);
  const [loading, setLoading] = useState(!fake);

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

  const value: SessionState = fake
    ? {
        loading: false,
        signedIn: fakeSignedIn,
        userId: fakeSignedIn ? 'm-me' : null,
        signIn: async () => {
          setFakeSignedIn(true);
          return { error: null };
        },
        signOut: async () => setFakeSignedIn(false),
      }
    : {
        loading,
        signedIn: !!session,
        userId: session?.user.id ?? null,
        signIn: async (email, password) => {
          const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
          return { error };
        },
        signOut: async () => {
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
