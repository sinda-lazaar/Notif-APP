import assert from 'node:assert/strict';
import { test } from 'node:test';

import { summary, toSent } from '@/features/alerts/data/map-sent';

const conf = (member_id: string, name: string, status: string, limit: string | null = null) => ({
  alert_id: 'a',
  member_id,
  status: status as 'seen',
  refusal_reason: status === 'refused' ? 'busy' : null,
  confirmed_at: null,
  reminders_sent: 0,
  last_sent_at: null,
  limit_reached_at: limit,
  member: { full_name: name },
});

const alert = (id: string, created_at: string, confirmations: ReturnType<typeof conf>[]) => ({
  id,
  sender_id: 's',
  type: 'task' as const,
  urgency: 'urgent' as const,
  body: id,
  reminder_limit: 3,
  created_at,
  confirmations,
});

test('recipients needing attention come first: limit reached, then not confirmed, then refused', () => {
  const [a] = toSent([
    alert('a', '2026-12-20T00:00:00Z', [
      conf('1', 'Amal', 'done'),
      conf('2', 'Badr', 'refused'),
      conf('3', 'Chiraz', 'not_confirmed'),
      conf('4', 'Dali', 'not_confirmed', '2026-12-20T01:00:00Z'),
    ]),
  ]);
  assert.deepEqual(
    a.recipients.map((r) => r.member_name),
    ['Dali', 'Chiraz', 'Badr', 'Amal'],
  );
  assert.equal(a.recipients[2].refusal_reason, 'busy');
});

test('sent alerts come newest first, with a summary', () => {
  const out = toSent([
    alert('old', '2026-12-01T00:00:00Z', []),
    alert('new', '2026-12-20T00:00:00Z', [
      conf('1', 'A', 'yes'),
      conf('2', 'B', 'not_confirmed', '2026-12-20T01:00:00Z'),
      conf('3', 'C', 'refused'),
    ]),
  ]);
  assert.deepEqual(
    out.map((a) => a.id),
    ['new', 'old'],
  );
  assert.deepEqual(summary(out[0]), { answered: 2, total: 3, refused: 1, limitReached: 1 });
});
