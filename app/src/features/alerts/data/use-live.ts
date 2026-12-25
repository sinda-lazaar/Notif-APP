import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { RETRY_MS } from '@/lib/retry';
import type { Unsubscribe } from '@/features/alerts/data/source';

/** Changes that arrive together (40 answers to one alert) cause one reload. */
const RELOAD_DELAY_MS = 500;

export interface Loadable<T> {
  value: T | null;
  loading: boolean;
  error: string | null;
  reload(): Promise<void>;
}

/** Loads a value and keeps it up to date. `load` and `subscribe` must not change between renders. */
export function useLive<T>(
  load: () => Promise<T>,
  subscribe: (onChange: () => void) => Unsubscribe,
  errorText: string,
): Loadable<T> {
  const [value, setValue] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setValue(await load());
      setError(null);
    } catch {
      setError(errorText);
    } finally {
      setLoading(false);
    }
  }, [load, errorText]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    // reload is async and sets state only after its await: not a synchronous setState.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    const unsubscribe = subscribe(() => {
      timer ??= setTimeout(() => {
        timer = null;
        reload();
      }, RELOAD_DELAY_MS);
    });
    // Changes missed while the app was in the background are not sent again.
    const appState = AppState.addEventListener('change', (s) => s === 'active' && reload());
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
      appState.remove();
    };
  }, [reload, subscribe]);

  useEffect(() => {
    if (!error) return;
    const timer = setInterval(reload, RETRY_MS);
    return () => clearInterval(timer);
  }, [error, reload]);

  return { value, loading, error, reload };
}
