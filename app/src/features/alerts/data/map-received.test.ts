import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toReceived } from '@/features/alerts/data/map-received';

const row = (id: string, created_at: string, status = 'not_confirmed') => ({
  status: status as 'not_confirmed',
  refusal_reason: null,
  confirmed_at: null,
  alert: {
    id,
    sender_id: 's',
    type: 'task' as const,
    urgency: 'normal' as const,
    body: id,
    reminder_limit: 3,
    created_at,
    sender: { full_name: 'Sender' },
  },
});

test("rows become alerts with the sender's name and my status, newest first", () => {
  const out = toReceived([row('old', '2026-12-01T00:00:00Z'), row('new', '2026-12-20T00:00:00Z', 'seen')]);
  assert.deepEqual(
    out.map((a) => a.id),
    ['new', 'old'],
  );
  assert.equal(out[0].sender_name, 'Sender');
  assert.equal(out[0].my_status, 'seen');
});

test('a row whose alert cannot be read is skipped', () => {
  assert.equal(toReceived([{ ...row('x', '2026-12-01T00:00:00Z'), alert: null }]).length, 0);
});
