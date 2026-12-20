import { useCallback, useEffect, useState } from 'react';

import type { SentAlert } from '@/types/contract';

import { senderData } from '@/features/alerts/data/sender';

function useLive<T>(load: () => Promise<T>) {
  const [value, setValue] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setValue(await load());
      setError(null);
    } catch {
      setError('Could not load. Pull down to try again.');
    } finally {
      setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    reload();
    return senderData.subscribeSent(reload);
  }, [reload]);
  return { value, loading, error, reload };
}

export function useSentAlerts() {
  return useLive<SentAlert[]>(useCallback(() => senderData.listSentAlerts(), []));
}

export function useSentAlert(id: string) {
  return useLive<SentAlert | null>(useCallback(() => senderData.getSentAlert(id), [id]));
}
