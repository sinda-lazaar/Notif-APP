import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { StatusText, UrgencyBadge, statusLook } from '@/components/alert-badges';
import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { RefuseBox } from '@/components/refuse-box';
import { Button, ErrorText, Loading, colors, font, shadow, type } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { useMyAlert } from '@/features/alerts/data/hooks';
import { answerButtons } from '@/features/alerts/answers';
import { formatWhen } from '@/lib/format';
import { type Answer, type ReceivedAlert, STATUS_LABELS, TYPE_LABELS } from '@/types/contract';

// T40: the full alert, answered with one tap.
export default function AlertDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const headerHeight = useHeaderHeight();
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
      <View style={[styles.screen, styles.content]}>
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
    // The answers are at the bottom: the reason of a refusal must stay above the keyboard.
    <KeyboardAvoidingView style={styles.screen} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: 'Alert' }} />
        <View style={styles.sender}>
          <Avatar name={current.sender_name} size={56} />
          <View style={styles.who}>
            <Text style={type.heading}>{current.sender_name}</Text>
            <Text style={type.meta}>
              {TYPE_LABELS[current.type]}, {formatWhen(current.created_at)}
            </Text>
          </View>
          <UrgencyBadge urgency={current.urgency} />
        </View>
        <View style={[styles.bubble, styles.theirs]}>
          <Text style={styles.body} selectable>
            {current.body}
          </Text>
        </View>

        {current.my_status === 'not_confirmed' ? (
          <View style={styles.mine}>
            <Text style={type.meta}>Your answer</Text>
            <StatusText status={current.my_status} />
          </View>
        ) : (
          <View style={styles.mine}>
            <View style={[styles.bubble, styles.reply, current.my_status === 'refused' && { backgroundColor: colors.danger }]}>
              <View style={styles.replyHead}>
                <Icon name={statusLook(current.my_status).icon} size={20} color="#fff" />
                <Text style={[type.heading, { color: '#fff' }]}>{STATUS_LABELS[current.my_status]}</Text>
              </View>
              {current.my_status === 'refused' && current.my_refusal_reason && (
                <Text style={[type.body, { color: '#fff' }]}>{current.my_refusal_reason}</Text>
              )}
            </View>
            <Text style={[type.meta, { textAlign: 'right' }]}>
              Your answer{current.my_confirmed_at ? `, ${formatWhen(current.my_confirmed_at)}` : ''}
            </Text>
          </View>
        )}

        <View style={styles.buttons}>
          <View style={styles.answers}>
            {answerButtons(current.type).map(({ answer, label }) => (
              <View key={answer} style={styles.answer}>
                <Button
                  title={label}
                  selected={current.my_status === answer}
                  onPress={() => save(answer)}
                  busy={saving === answer}
                  disabled={saving !== null}
                  kind={['not_confirmed', answer].includes(current.my_status) ? 'primary' : 'secondary'}
                />
              </View>
            ))}
          </View>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, padding: 16, paddingBottom: 48, gap: 16 },
  sender: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 8 },
  who: { flex: 1, minWidth: 132 },
  bubble: { borderRadius: 24, padding: 20 },
  theirs: { backgroundColor: colors.card, borderTopLeftRadius: 8, ...shadow },
  body: { ...StyleSheet.flatten(type.heading), fontFamily: font.medium, fontSize: 22, lineHeight: 32 },
  mine: { alignItems: 'flex-end', gap: 8 },
  reply: { backgroundColor: colors.primary, borderBottomRightRadius: 8, paddingVertical: 16, maxWidth: '85%', gap: 4 },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttons: { gap: 12, marginTop: 'auto', paddingTop: 16 },
  answers: { flexDirection: 'row', gap: 12 },
  answer: { flex: 1 },
  retry: { gap: 12 },
});
