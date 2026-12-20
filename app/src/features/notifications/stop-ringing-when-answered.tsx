import { useEffect } from 'react';

import { data } from '@/features/alerts/data';

import { alarm } from '@/features/notifications/alarm';

/** T48: the ringing stops as soon as the member has answered the alert, wherever they answered it. */
export function StopRingingWhenAnswered() {
  useEffect(() => {
    let busy = false;
    async function check() {
      if (busy) return;
      busy = true;
      try {
        const ringing = await alarm.ringing();
        for (const r of ringing) {
          const a = await data.getMyAlert(r.alertId);
          if (a && a.my_status !== 'not_confirmed') await alarm.stop(r.alertId);
        }
      } catch {
        // Next change tries again.
      } finally {
        busy = false;
      }
    }
    check();
    return data.subscribeMyAlerts(check);
  }, []);
  return null;
}
