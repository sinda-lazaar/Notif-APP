import { usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { alarm } from '@/features/notifications/alarm';

/** T49: whenever the app comes to the front while an alert rings, show the alarm screen. */
export function OpenRingingAlarm() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    async function check() {
      const [first] = await alarm.ringing();
      if (first && !pathname.startsWith('/ring/')) {
        router.push({ pathname: '/ring/[id]', params: { id: first.alertId } });
      }
    }
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, [pathname, router]);
  return null;
}
