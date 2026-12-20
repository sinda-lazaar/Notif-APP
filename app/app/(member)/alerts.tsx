import { Text } from 'react-native';

import { Button, Screen, Title } from '@/components/ui';
import { useSession } from '@/features/auth/session';

// Temporary until the alert list is built (T39).
export default function AlertListScreen() {
  const { signOut } = useSession();
  return (
    <Screen>
      <Title>Alert App</Title>
      <Text>You are logged in.</Text>
      <Button title="Log out" kind="secondary" onPress={signOut} />
    </Screen>
  );
}
