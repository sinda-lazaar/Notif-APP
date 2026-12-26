import { useEffect } from 'react';

import { data } from '@/features/alerts/data';
import { useSession } from '@/features/auth/session';

import { startDeviceTokenSync } from '@/features/notifications/device-token';
import { PushHandling } from '@/features/notifications/push-handling';

/**
 * Mount once inside SessionProvider.
 * - Push handling, the alarm screen and the first-start setup (T46, T49, T50) run
 *   whenever a member is logged in, in fake-data mode too, so the alarm can be
 *   tested from Developer tools without a backend.
 * - The phone's token is saved to Supabase (T45) only with the real backend.
 */
export function DeviceTokenSync() {
  const { signedIn, member } = useSession();
  const loggedIn = signedIn && !!member;
  const syncToken = loggedIn && data.kind === 'supabase';

  useEffect(() => {
    if (!syncToken) return;
    return startDeviceTokenSync((message) => console.warn(message));
  }, [syncToken, member?.id]);

  return loggedIn ? <PushHandling /> : null;
}