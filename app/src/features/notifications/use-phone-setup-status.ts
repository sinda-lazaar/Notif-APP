import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { getPhoneSetupStatus, type PhoneSetupStatus } from '@/features/notifications/phone-setup';

/** The phone's settings, read again when the member comes back from an Android dialog or settings page. */
export function usePhoneSetupStatus(): [PhoneSetupStatus | null, () => void] {
  const [status, setStatus] = useState<PhoneSetupStatus | null>(null);
  const refresh = useCallback(() => {
    getPhoneSetupStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);
  useFocusEffect(
    useCallback(() => {
      refresh();
      const sub = AppState.addEventListener('change', (s) => s === 'active' && refresh());
      return () => sub.remove();
    }, [refresh]),
  );
  return [status, refresh];
}
