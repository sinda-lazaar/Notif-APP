import { Redirect } from 'expo-router';

import { useSession } from '@/features/auth/session';

// Opens the login screen, or the alert list once logged in.
export default function Index() {
  const { signedIn } = useSession();
  return <Redirect href={signedIn ? '/alerts' : '/login'} />;
}
