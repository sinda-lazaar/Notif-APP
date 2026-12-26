import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';

import { typeIcon, urgencyColor, urgencyIcon } from '@/components/alert-badges';
import { Choice } from '@/components/choice';
import { RecipientPicker } from '@/components/recipient-picker';
import { Button, ErrorText, Field, colors, type as text } from '@/components/ui';
import { data } from '@/features/alerts/data';
import { retryUntilDone } from '@/lib/retry';
import { senderData } from '@/features/alerts/data/sender';
import { deliveryResult } from '@/features/alerts/delivery';
import { isResponsible } from '@/features/auth/roles';
import { sendFormProblems, urgencyOptions } from '@/features/alerts/send-form';
import { useSession } from '@/features/auth/session';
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
  const router = useRouter();
  const { member } = useSession();
  const [members, setMembers] = useState<Member[]>([]);
  const [type, setType] = useState<AlertType | null>(null);
  const [body, setBody] = useState('');
  const [membersError, setMembersError] = useState<string | null>(null);
  const [recipientIds, setRecipientIds] = useState<string[]>([]);
  const [urgency, setUrgency] = useState<Urgency | null>(null);
  const [problems, setProblems] = useState<ReturnType<typeof sendFormProblems>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    text: string;
    retry?: { alertId: string; recipientIds: string[] };
    follow?: string;
  } | null>(null);

  useEffect(
    () =>
      retryUntilDone(
        async () => {
          setMembers(await data.listMembers());
          setMembersError(null);
        },
        () => setMembersError('Could not load the members. Trying again…'),
      ),
    [],
  );

  // T43: the role comes from the database (session.member), never from the phone.
  const urgencies = urgencyOptions(isResponsible(member));

  async function send() {
    setResult(null);
    const values = { type, body, recipientIds, urgency };
    const p = sendFormProblems(values);
    setProblems(p);
    if (Object.keys(p).length > 0) return;
    if (urgency === 'urgent') {
      const confirmed = await new Promise<boolean>((resolve) =>
        Alert.alert(
          'Send an urgent alert?',
          `It will ring ${recipientIds.length} phone(s) like an alarm, even when they are locked.`,
          [
            { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Send urgent', style: 'destructive', onPress: () => resolve(true) },
          ],
          { cancelable: true, onDismiss: () => resolve(false) },
        ),
      );
      if (!confirmed) return;
    }
    setBusy(true);
    const r = await senderData.sendAlert({ type: type!, urgency: urgency!, body, recipientIds });
    setBusy(false);
    if (r.ok) {
      const d = deliveryResult(r.delivery);
      setResult({ ...d, follow: r.alertId, retry: d.ok ? undefined : { alertId: r.alertId, recipientIds } });
      if (d.ok) {
        setBody('');
        setRecipientIds([]);
      }
    } else if (r.reason === 'not_delivered') {
      setResult({
        ok: false,
        text: 'The alert was saved but the push was not sent.',
        retry: { alertId: r.alertId, recipientIds },
      });
    } else if (r.reason === 'urgent_not_allowed') {
      setResult({
        ok: false,
        text: 'The database refused this urgent alert: only responsibles can send urgent alerts.',
      });
    } else {
      setResult({ ok: false, text: 'We could not confirm that the alert was sent. Look in Sent alerts before you send it again.' });
    }
  }

  // The recipients of that alert: the selection on the screen can have changed since.
  async function retry(alertId: string, recipientIds: string[]) {
    setBusy(true);
    const r = await senderData.retryDelivery(alertId, recipientIds);
    setBusy(false);
    const d = r.ok ? deliveryResult(r.delivery) : { ok: false, text: 'Still not sent. Try again.' };
    setResult({ ...d, follow: r.ok ? alertId : undefined, retry: d.ok ? undefined : { alertId, recipientIds } });
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: 'Send an alert' }} />
        <Choice
          label="Type"
          options={ALERT_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t], icon: typeIcon[t] }))}
          value={type}
          onChange={setType}
        />
        <ErrorText>{problems.type}</ErrorText>
        <Field label="Text" value={body} onChangeText={setBody} multiline maxLength={2001} />
        <ErrorText>{problems.body}</ErrorText>
        <RecipientPicker members={members} selected={recipientIds} onChange={setRecipientIds} />
        <ErrorText>{membersError ?? problems.recipientIds}</ErrorText>
        <Choice
          label="Urgency"
          options={urgencies.map((u) => ({ value: u, label: URGENCY_LABELS[u], color: urgencyColor[u], icon: urgencyIcon[u] }))}
          value={urgency}
          onChange={setUrgency}
        />
        <ErrorText>{problems.urgency}</ErrorText>
        <Button title="Send" icon="send" onPress={send} busy={busy} />
        {result && (
          <Text
            style={[text.strong, { color: result.ok ? colors.ok : colors.danger }]}
            accessibilityRole="alert"
          >
            {result.text}
          </Text>
        )}
        {result?.retry && (
          <Button title="Try sending again" kind="secondary" onPress={() => retry(result.retry!.alertId, result.retry!.recipientIds)} />
        )}
        {result?.follow && (
          <Button
            title="Follow the answers"
            kind="secondary"
            onPress={() => router.push({ pathname: '/tracking/[id]', params: { id: result.follow! } })}
          />
        )}
        <Button title="Sent alerts" icon="sent" kind="secondary" onPress={() => router.push('/tracking')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 48, gap: 20 },
});
