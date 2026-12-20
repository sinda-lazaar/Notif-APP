import { Stack } from 'expo-router';
import { Text } from 'react-native';

import { Screen } from '@/components/ui';

// Placeholder: the send form is built in T42 (Role A).
export default function Send() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Send an alert' }} />
      <Text>The send form comes in T42.</Text>
    </Screen>
  );
}
