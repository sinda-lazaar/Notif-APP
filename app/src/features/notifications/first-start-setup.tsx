import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { isPhoneSetupDone } from '@/features/notifications/phone-setup';

/** T50: at first start after login, open the phone setup steps once. */
export function FirstStartSetup() {
  const router = useRouter();
  useEffect(() => {
    isPhoneSetupDone().then((done) => {
      if (!done) router.push('/phone-setup');
    });
  }, [router]);
  return null;
}
