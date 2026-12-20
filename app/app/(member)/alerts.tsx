import { Stack, router } from 'expo-router';
import { Text } from 'react-native';

import { Button, Screen } from '@/components/ui';
import { isResponsible } from '@/features/auth/roles';
import { useSession } from '@/features/auth/session';

// Member home. The alert list replaces the placeholder text in T39.
export default function MemberHome() {
  const { member } = useSession();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'My alerts' }} />
      <Text>Hello {member?.full_name}.</Text>
      {isResponsible(member) && <Button title="Send an alert" onPress={() => router.push('/send')} />}
      <Button title="Settings" kind="secondary" onPress={() => router.push('/settings')} />
    </Screen>
  );
}
