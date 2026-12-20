import { Stack } from 'expo-router';

import { Button, Screen } from '@/components/ui';
import { useSession } from '@/features/auth/session';

// Completed in T51.
export default function Settings() {
  const { signOut } = useSession();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Button title="Log out" kind="secondary" onPress={signOut} />
    </Screen>
  );
}
