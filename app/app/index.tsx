import { Redirect } from 'expo-router';

import { allowedAreas } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';

// Sends each person to the first screen of their role (T38).
export default function Index() {
  const { signedIn, member } = useSession();
  if (!signedIn) return <Redirect href="/login" />;
  return <Redirect href={allowedAreas(signedIn, member).includes('member') ? '/alerts' : '/join'} />;
}
