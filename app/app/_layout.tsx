import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { ConfigErrorScreen } from '@/components/config-error-screen';
import { DeviceTokenSync } from '@/features/notifications/device-token-sync';
import { Loading } from '@/components/ui';
import { configResult } from '@/lib/env';
import { allowedAreas } from '@/features/auth/roles';
import { SessionProvider, useSession } from '@/features/auth/session';

// T38: each person sees only the screens of their role. A screen outside the
// allowed areas does not exist for them: opening its address sends them back.
function Routes() {
  const { loading, signedIn, member } = useSession();
  const areas = allowedAreas(signedIn, member);
  // The Stack stays mounted while loading: Expo Router needs its root navigator from
  // the first render, and unmounting it on login/logout raised unhandled navigation actions.
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={areas.includes('auth')}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={areas.includes('member')}>
          <Stack.Screen name="(member)" />
        </Stack.Protected>
        <Stack.Protected guard={areas.includes('sender')}>
          <Stack.Screen name="(sender)" />
        </Stack.Protected>
      </Stack>
      {loading && (
        <View style={StyleSheet.absoluteFill}>
          <Loading />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  if (!configResult.ok) return <ConfigErrorScreen missing={configResult.missing} />;
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Routes />
      <DeviceTokenSync />
    </SessionProvider>
  );
}
