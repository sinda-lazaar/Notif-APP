import { useCallback, useEffect, useState } from 'react';

import type { ReceivedAlert } from '@/types/contract';

import { data } from '@/features/alerts/data';

export interface Loadable<T> {
  value: T | null;
  loading: boolean;
  error: string | null;
  reload(): Promise<void>;
}

/** The logged-in member's alerts, kept up to date live (T39). */
export function useMyAlerts(): Loadable<ReceivedAlert[]> {
  const [value, setValue] = useState<ReceivedAlert[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setValue(await data.listMyAlerts());
      setError(null);
    } catch {
      setError('Could not load your alerts. Pull down to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    return data.subscribeMyAlerts(reload);
  }, [reload]);

  return { value, loading, error, reload };
}

/** One alert of the logged-in member, kept up to date live (T40). */
export function useMyAlert(alertId: string): Loadable<ReceivedAlert> {
  const [value, setValue] = useState<ReceivedAlert | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setValue(await data.getMyAlert(alertId));
      setError(null);
    } catch {
      setError('Could not load this alert.');
    } finally {
      setLoading(false);
    }
  }, [alertId]);

  useEffect(() => {
    reload();
    return data.subscribeMyAlerts(reload);
  }, [reload]);

  return { value, loading, error, reload };
}
