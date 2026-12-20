import { Redirect } from 'expo-router';

import { useSession } from '@/features/auth/session';

// Logged out: login. Logged in but not a member yet: join with a code. Member: alert list.
export default function Index() {
  const { signedIn, member } = useSession();
  if (!signedIn) return <Redirect href="/login" />;
  return <Redirect href={member ? '/alerts' : '/join'} />;
}
