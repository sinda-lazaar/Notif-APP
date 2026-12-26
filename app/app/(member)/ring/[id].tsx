import { Stack, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { type CSSAnimationProperties, useReducedMotion } from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { Notches } from '@/components/roll-call';
import { Button, ErrorText, colors, font, type as text } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { useMyAlert } from '@/features/alerts/data/hooks';
import { alarm, type RingRequest } from '@/features/notifications/alarm';
import { answerButtons } from '@/features/alerts/answers';
import type { Answer } from '@/types/contract';

// Test alarms that are not real alerts: from Developer tools (T47) and from
// the test-push function (T14). There is nothing to open for them.
const TEST_ALERT_IDS = ['dev-test', 'test'];

// The bell swings only while the phone really rings. Reanimated CSS animation:
// kept out of StyleSheet.create, whose types do not know animationName.
const swing: CSSAnimationProperties = {
  animationName: {
    '0%': { transform: [{ rotate: '0deg' }] },
    '10%': { transform: [{ rotate: '14deg' }] },
    '20%': { transform: [{ rotate: '-14deg' }] },
    '30%': { transform: [{ rotate: '10deg' }] },
    '40%': { transform: [{ rotate: '-6deg' }] },
    '50%': { transform: [{ rotate: '0deg' }] },
    '100%': { transform: [{ rotate: '0deg' }] },
  },
  animationDuration: 1400,
  animationIterationCount: 'infinite',
};

// T49: full-screen alarm, shown over the lock screen while an urgent alert rings.
export default function RingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // A second alert can replace the first on this screen: never mix their text and answers.
  return <Ring key={id} id={id} />;
}

function Ring({ id }: { id: string }) {
  const router = useRouter();
  const isTest = TEST_ALERT_IDS.includes(id);
  const focused = useIsFocused();
  const still = useReducedMotion();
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
      {focused && <StatusBar style="light" />}
      <View style={styles.head}>
        <Notches size={96} notch={(i) => (i % 5 === 4 ? null : '#fff')}>
          <Animated.View style={ringing && !still ? swing : null}>
            <Icon name="alarm" size={44} color="#fff" />
          </Animated.View>
        </Notches>
        <View style={{ flex: 1 }}>
          <Text style={styles.urgent}>Urgent</Text>
          {sender ? <Text style={styles.sender}>From {sender}</Text> : null}
        </View>
      </View>
      <ScrollView style={styles.message}>
        <Text style={styles.body}>{body}</Text>
      </ScrollView>
      <View style={styles.buttons}>
        {type &&
          answerButtons(type).map(({ answer: a, label }) => (
            <Button
              key={a}
              title={label}
              kind="onAlarm"
              onPress={() => answer(a)}
              busy={saving === a}
              disabled={saving !== null}
            />
          ))}
        <ErrorText color="#fff">{error}</ErrorText>
        <Button
          title={isTest ? 'Stop ringing' : 'Stop ringing and open'}
          kind="onAlarmQuiet"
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
  screen: { flex: 1, backgroundColor: colors.alarm, padding: 24, paddingTop: 80, paddingBottom: 48 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  urgent: { ...StyleSheet.flatten(text.display), color: '#fff', fontSize: 48, lineHeight: 56 },
  sender: { ...StyleSheet.flatten(text.body), color: '#f8d9d7' },
  message: { flex: 1, marginVertical: 32 },
  body: { color: '#fff', fontFamily: font.medium, fontSize: 32, lineHeight: 44, letterSpacing: -0.4 },
  buttons: { gap: 12 },
});
