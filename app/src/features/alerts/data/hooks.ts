import { useCallback } from 'react';

import { data } from '@/features/alerts/data';
import { useLive } from '@/features/alerts/data/use-live';

/** The logged-in member's alerts, kept up to date live (T39). */
export function useMyAlerts() {
  return useLive(
    data.listMyAlerts,
    data.subscribeMyAlerts,
    'Could not load your alerts. Pull down to try again.',
  );
}

/** One alert of the logged-in member, kept up to date live (T40). */
export function useMyAlert(alertId: string) {
  return useLive(
    useCallback(() => data.getMyAlert(alertId), [alertId]),
    data.subscribeMyAlerts,
    'Could not load this alert.',
  );
}
