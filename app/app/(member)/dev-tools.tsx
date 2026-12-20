import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Button, ErrorText, colors } from '@/components/ui';
import { getFcmToken } from '@/features/notifications/fcm';

// Development-only tools (Role D). Open with: alertapp://dev-tools
// Not available in a real-use build.
export default function DevTools() {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!__DEV__) return;
    getFcmToken()
      .then((t) => {
        setToken(t);
        // T13: also in the logs, to give to Role B for the test push (T14).
        console.log('FCM token:', t);
      })
      .catch((e: Error) => setError(`No FCM token: ${e.message}`));
  }, []);

  if (!__DEV__) return <Text style={styles.text}>Not available in this build.</Text>;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Developer tools' }} />
      <Text style={styles.heading}>FCM token of this phone (T13)</Text>
      <ErrorText>{error}</ErrorText>
      <Text style={styles.token} selectable>
        {token ?? (error ? '' : 'Loading…')}
      </Text>
      <Button
        title={copied ? 'Copied' : 'Copy token'}
        disabled={!token}
        onPress={async () => {
          if (!token) return;
          await Clipboard.setStringAsync(token);
          setCopied(true);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, backgroundColor: colors.bg },
  heading: { fontSize: 17, fontWeight: '700', color: colors.text },
  token: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: colors.text,
    backgroundColor: colors.soft,
    padding: 10,
  },
  text: { padding: 20, fontSize: 16 },
});
