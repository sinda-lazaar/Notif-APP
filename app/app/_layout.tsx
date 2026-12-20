import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ConfigErrorScreen } from '@/components/config-error-screen';
import { configResult } from '@/lib/env';

export default function RootLayout() {
  if (!configResult.ok) return <ConfigErrorScreen missing={configResult.missing} />;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
