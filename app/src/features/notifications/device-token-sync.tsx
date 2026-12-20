import { useEffect } from 'react';

import { data } from '@/features/alerts/data';
import { useSession } from '@/features/auth/session';

import { startDeviceTokenSync } from '@/features/notifications/device-token';

/** Mount once inside SessionProvider: keeps this phone registered while a member is logged in (T45). */
export function DeviceTokenSync() {
  const { signedIn, member } = useSession();
  const active = signedIn && !!member && data.kind === 'supabase';

  useEffect(() => {
    if (!active) return;
    return startDeviceTokenSync((message) => console.warn(message));
  }, [active, member?.id]);

  return null;
}
