import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { StatusText, TypeBadge, UrgencyBadge } from '@/components/alert-badges';
import { RefuseBox } from '@/components/refuse-box';
import { Button, ErrorText, Loading, colors } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { useMyAlert } from '@/features/alerts/data/hooks';
import { answerButtons } from '@/features/alerts/answers';
import { formatWhen } from '@/lib/format';
import type { Answer, ReceivedAlert } from '@/types/contract';

// T40: the full alert, answered with one tap.
export default function AlertDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { value: alert, loading, error } = useMyAlert(id);
  const [shown, setShown] = useState<{ alert: ReceivedAlert; over: ReceivedAlert | null } | null>(null);
  const [saving, setSaving] = useState<Answer | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; retry: Answer; reason?: string } | null>(
    null,
  );

  if (loading) return <Loading />;
  // The answer just given, until the server's version is loaded again.
  const current = shown?.over === alert ? shown.alert : alert;
  if (!current) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: 'Alert' }} />
        <ErrorText>{error ?? 'This alert does not exist or was not sent to you.'}</ErrorText>
      </View>
    );
  }

  async function save(answer: Answer, reason?: string): Promise<boolean> {
    if (!current) return false;
    setSaveError(null);
    setSaving(answer);
    // Show the answer at once; back to the server's version if saving fails.
    setShown({
      over: alert,
      alert: {
        ...current,
        my_status: answer,
        my_refusal_reason: answer === 'refused' ? (reason ?? null) : null,
        my_confirmed_at: new Date().toISOString(),
      },
    });
    try {
      await data.answer(current.id, answer, reason);
      return true;
    } catch {
      setShown(null);
      setSaveError({
        message: 'Your answer was not saved. Check your connection and try again.',
        retry: answer,
        reason,
      });
      return false;
    } finally {
      setSaving(null);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Alert' }} />
      <View style={styles.badges}>
        <UrgencyBadge urgency={current.urgency} />
        <TypeBadge type={current.type} />
      </View>
      <Text style={styles.body} selectable>
        {current.body}
      </Text>
      <Text style={styles.meta}>
        From {current.sender_name}, {formatWhen(current.created_at)}
      </Text>

      <View style={styles.statusBox}>
        <Text style={styles.meta}>Your answer:</Text>
        <StatusText status={current.my_status} />
        {current.my_confirmed_at && <Text style={styles.meta}>{formatWhen(current.my_confirmed_at)}</Text>}
      </View>
      {current.my_status === 'refused' && current.my_refusal_reason && (
        <Text style={styles.reason}>Reason: {current.my_refusal_reason}</Text>
      )}

      <View style={styles.buttons}>
        {answerButtons(current.type).map(({ answer, label }) => (
          <Button
            key={answer}
            title={current.my_status === answer ? `${label} ✓` : label}
            onPress={() => save(answer)}
            busy={saving === answer}
            disabled={saving !== null}
            kind={current.my_status === answer ? 'secondary' : 'primary'}
          />
        ))}
        <RefuseBox onRefuse={(reason) => save('refused', reason)} disabled={saving !== null} />
      </View>

      {saveError && (
        <View style={styles.retry}>
          <ErrorText>{saveError.message}</ErrorText>
          <Button
            title="Try again"
            kind="secondary"
            onPress={() => save(saveError.retry, saveError.reason)}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 14 },
  badges: { flexDirection: 'row', gap: 8 },
  body: { fontSize: 20, lineHeight: 28, color: colors.text },
  meta: { color: colors.muted, fontSize: 14 },
  statusBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  reason: { fontSize: 15, color: colors.text },
  buttons: { gap: 10, marginTop: 8 },
  retry: { gap: 8 },
});
