import { router } from 'expo-router';
import { useEffect } from 'react';

import { isPhoneSetupDone } from '@/features/notifications/phone-setup';

/** T50: at first start after login, open the phone setup steps once. */
export function FirstStartSetup() {
  useEffect(() => {
    isPhoneSetupDone().then((done) => {
      if (!done) router.push('/phone-setup');
    });
  }, []);
  return null;
}
