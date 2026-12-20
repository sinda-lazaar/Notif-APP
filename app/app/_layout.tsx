import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ConfigErrorScreen } from '@/components/config-error-screen';
import { Loading } from '@/components/ui';
import { configResult } from '@/lib/env';
import { SessionProvider, useSession } from '@/features/auth/session';

function Routes() {
  const { loading, signedIn } = useSession();
  if (loading) return <Loading />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(member)" />
        <Stack.Screen name="(sender)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  if (!configResult.ok) return <ConfigErrorScreen missing={configResult.missing} />;
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Routes />
    </SessionProvider>
  );
}
