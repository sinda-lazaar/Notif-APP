import { useEffect } from 'react';

import { data } from '@/features/alerts/data';
import { useSession } from '@/features/auth/session';

import { startDeviceTokenSync } from '@/features/notifications/device-token';
import { PushHandling } from '@/features/notifications/push-handling';

/** Mount once inside SessionProvider: keeps this phone registered (T45) and handles pushes (T46) while a member is logged in. */
export function DeviceTokenSync() {
  const { signedIn, member } = useSession();
  const active = signedIn && !!member && data.kind === 'supabase';

  useEffect(() => {
    if (!active) return;
    return startDeviceTokenSync((message) => console.warn(message));
  }, [active, member?.id]);

  return active ? <PushHandling /> : null;
}
