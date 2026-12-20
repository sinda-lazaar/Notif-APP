import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { urgencyColor } from '@/components/alert-badges';
import { Choice } from '@/components/choice';
import { RecipientPicker } from '@/components/recipient-picker';
import { Button, ErrorText, Field, colors } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { senderData } from '@/features/alerts/data/sender';
import { sendFormProblems } from '@/features/alerts/send-form';
import {
  ALERT_TYPES,
  type AlertType,
  type Member,
  TYPE_LABELS,
  type Urgency,
  URGENCY_LABELS,
} from '@/types/contract';

// T42: a responsible sends an alert.
export default function SendAlert() {
  const [members, setMembers] = useState<Member[]>([]);
  const [type, setType] = useState<AlertType | null>(null);
  const [body, setBody] = useState('');
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [urgency, setUrgency] = useState<Urgency | null>(null);
  const [problems, setProblems] = useState<ReturnType<typeof sendFormProblems>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string; retry?: { alertId: string } } | null>(
    null,
  );

  useEffect(() => {
    data
      .listMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, []);

  const urgencies: Urgency[] = ['normal', 'important'];

  async function send() {
    setResult(null);
    const values = { type, body, recipientIds, urgency };
    const p = sendFormProblems(values);
    setProblems(p);
    if (Object.keys(p).length > 0) return;
    setBusy(true);
    const r = await senderData.sendAlert({ type: type!, urgency: urgency!, body, recipientIds });
    setBusy(false);
    if (r.ok) {
      setResult({ ok: true, text: `Alert sent to ${recipientIds.length} member(s).` });
      setBody('');
      setRecipientIds([]);
    } else if (r.reason === 'not_delivered') {
      setResult({
        ok: false,
        text: 'The alert was saved but the push was not sent.',
        retry: { alertId: r.alertId },
      });
    } else if (r.reason === 'urgent_not_allowed') {
      setResult({ ok: false, text: 'Only responsibles can send urgent alerts.' });
    } else {
      setResult({ ok: false, text: 'The alert was not sent. Check your connection and try again.' });
    }
  }

  async function retry(alertId: string) {
    setBusy(true);
    const r = await senderData.retryDelivery(alertId, recipientIds);
    setBusy(false);
    setResult(
      r.ok
        ? { ok: true, text: 'Alert sent.' }
        : { ok: false, text: 'Still not sent. Try again.', retry: { alertId } },
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: 'Send an alert' }} />
        <Choice
          label="Type"
          options={ALERT_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] }))}
          value={type}
          onChange={setType}
        />
        <ErrorText>{problems.type}</ErrorText>
        <Field label="Text" value={body} onChangeText={setBody} multiline maxLength={2001} />
        <ErrorText>{problems.body}</ErrorText>
        <RecipientPicker members={members} selected={recipientIds} onChange={setRecipientIds} />
        <ErrorText>{problems.recipientIds}</ErrorText>
        <Choice
          label="Urgency"
          options={urgencies.map((u) => ({ value: u, label: URGENCY_LABELS[u], color: urgencyColor[u] }))}
          value={urgency}
          onChange={setUrgency}
        />
        <ErrorText>{problems.urgency}</ErrorText>
        <Button title="Send" onPress={send} busy={busy} />
        {result && (
          <Text
            style={[styles.result, { color: result.ok ? colors.ok : colors.danger }]}
            accessibilityRole="alert"
          >
            {result.text}
          </Text>
        )}
        {result?.retry && (
          <Button title="Try sending again" kind="secondary" onPress={() => retry(result.retry!.alertId)} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, backgroundColor: colors.bg },
  result: { fontSize: 16, fontWeight: '600' },
});
