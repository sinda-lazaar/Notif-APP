import { useState } from 'react';

import { REFUSAL_MAX, refusalProblem } from '@/features/alerts/refusal';

import { Button, Card, ErrorText, Field } from '@/components/ui';

// T41: "Refuse" opens a field for the reason. Empty reasons cannot be sent.
export function RefuseBox(props: { onRefuse: (reason: string) => Promise<boolean>; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return <Button title="Refuse" kind="danger" onPress={() => setOpen(true)} disabled={props.disabled} />;
  }

  async function send() {
    const p = refusalProblem(reason);
    setProblem(p);
    if (p) return;
    setBusy(true);
    const ok = await props.onRefuse(reason.trim());
    setBusy(false);
    if (ok) {
      setOpen(false);
      setReason('');
    }
  }

  return (
    <Card>
      <Field
        label="Why do you refuse?"
        value={reason}
        onChangeText={(t) => {
          setReason(t);
          if (problem) setProblem(null);
        }}
        multiline
        maxLength={REFUSAL_MAX + 1}
        autoFocus
      />
      <ErrorText>{problem}</ErrorText>
      <Button
        title="Send refusal"
        kind="danger"
        onPress={send}
        busy={busy}
        disabled={reason.trim().length === 0}
      />
      <Button title="Cancel" kind="secondary" onPress={() => setOpen(false)} disabled={busy} />
    </Card>
  );
}
