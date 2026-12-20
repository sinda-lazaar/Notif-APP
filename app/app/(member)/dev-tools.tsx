import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, ErrorText, colors } from '@/components/ui';
import { getFcmToken } from '@/features/notifications/fcm';
import { alarm } from '@/features/notifications/alarm';

const DELAYS = [0, 10, 30];

// Development-only tools (Role D). Open with: alertapp://dev-tools
// Not available in a real-use build.
export default function DevTools() {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [delay, setDelay] = useState(10);
  const [ringInfo, setRingInfo] = useState<string | null>(null);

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

  if (!__DEV__) return <Text style={[styles.text, { padding: 20 }]}>Not available in this build.</Text>;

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

      <Text style={styles.heading}>Test the alarm without a push (T47)</Text>
      <Text style={styles.text}>
        Starts the alarm with a fake urgent alert. Pick a delay, press the button, then lock the phone.
      </Text>
      <View style={styles.row}>
        {DELAYS.map((d) => (
          <View key={d} style={{ flex: 1 }}>
            <Button
              title={d === 0 ? 'Now' : `${d} s`}
              kind={d === delay ? 'primary' : 'secondary'}
              onPress={() => setDelay(d)}
            />
          </View>
        ))}
      </View>
      <Button
        title="Ring the alarm"
        kind="danger"
        onPress={async () => {
          await alarm.ringLater(
            {
              alertId: 'dev-test',
              type: null,
              title: 'Urgent alert (test)',
              body: 'Fake urgent alert from the developer tools.',
            },
            delay,
          );
          setRingInfo(delay === 0 ? 'Ringing.' : `Rings in ${delay} seconds. Lock the phone now.`);
        }}
      />
      <Button
        title="Stop ringing"
        kind="secondary"
        onPress={async () => {
          await alarm.stop('dev-test');
          setRingInfo(null);
        }}
      />
      {ringInfo && <Text style={styles.text}>{ringInfo}</Text>}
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
  text: { fontSize: 15, color: '#333' },
  row: { flexDirection: 'row', gap: 8 },
});
