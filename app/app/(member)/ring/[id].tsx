import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, ErrorText } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { useMyAlert } from '@/features/alerts/data/hooks';
import { alarm, type RingRequest } from '@/features/notifications/alarm';
import { answerButtons } from '@/features/alerts/answers';
import type { Answer } from '@/types/contract';

// Test alarms that are not real alerts: from Developer tools (T47) and from
// the test-push function (T14). There is nothing to open for them.
const TEST_ALERT_IDS = ['dev-test', 'test'];

// T49: full-screen alarm, shown over the lock screen while an urgent alert rings.
export default function RingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // A second alert can replace the first on this screen: never mix their text and answers.
  return <Ring key={id} id={id} />;
}

function Ring({ id }: { id: string }) {
  const isTest = TEST_ALERT_IDS.includes(id);
  const { value: alert } = useMyAlert(id);
  const [ringing, setRinging] = useState<RingRequest | null>(null);
  const [saving, setSaving] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    alarm.ringing().then((list) => setRinging(list.find((r) => r.alertId === id) ?? null));
  }, [id]);

  // Works even before the alert is loaded (no network yet): the ringing
  // notification carries the text and the type.
  const type = alert?.type ?? ringing?.type ?? null;
  const body = alert?.body ?? ringing?.body ?? '';
  const sender = alert?.sender_name;

  async function answer(a: Answer) {
    setError(null);
    setSaving(a);
    try {
      await data.answer(id, a);
      await alarm.stop(id);
      router.dismissTo('/alerts');
    } catch {
      setError('Not saved. Check your connection and try again.');
    } finally {
      setSaving(null);
    }
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.urgent}>URGENT</Text>
      {sender ? <Text style={styles.sender}>From {sender}</Text> : null}
      <Text style={styles.body}>{body}</Text>
      <View style={styles.buttons}>
        {type &&
          answerButtons(type).map(({ answer: a, label }) => (
            <Button
              key={a}
              title={label}
              onPress={() => answer(a)}
              busy={saving === a}
              disabled={saving !== null}
            />
          ))}
        <ErrorText>{error}</ErrorText>
        <Button
          title={isTest ? 'Stop ringing' : 'Stop ringing and open'}
          kind="secondary"
          onPress={async () => {
            await alarm.stop(id);
            if (isTest) router.dismissTo('/alerts');
            else router.replace({ pathname: '/confirm', params: { id } });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#7f0000', padding: 24, paddingTop: 80, gap: 16 },
  urgent: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: 2 },
  sender: { color: '#ffcdd2', fontSize: 18 },
  body: { color: '#fff', fontSize: 24, lineHeight: 32 },
  // White: the blue button text and the red error text cannot be read on dark red.
  buttons: { marginTop: 'auto', gap: 12, padding: 16, borderRadius: 16, backgroundColor: '#fff' },
});