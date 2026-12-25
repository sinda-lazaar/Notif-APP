import { useCallback } from 'react';

import { senderData } from '@/features/alerts/data/sender';
import { useLive } from '@/features/alerts/data/use-live';

const ERROR = 'Could not load. Pull down to try again.';

export function useSentAlerts() {
  return useLive(senderData.listSentAlerts, senderData.subscribeSent, ERROR);
}

export function useSentAlert(id: string) {
  return useLive(
    useCallback(() => senderData.getSentAlert(id), [id]),
    senderData.subscribeSent,
    ERROR,
  );
}
