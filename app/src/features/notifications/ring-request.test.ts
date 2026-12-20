import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parsePushData } from '@/features/notifications/push-data';
import { ringRequestFor } from '@/features/notifications/ring-request';

test("an urgent alert rings with the sender's name", () => {
  const r = ringRequestFor(
    parsePushData({ kind: 'alert', alert_id: 'a1', urgency: 'urgent', sender_name: 'Adem', body: 'Go' })!,
  );
  assert.deepEqual(r, { alertId: 'a1', type: null, title: 'Urgent alert from Adem', body: 'Go' });
});

test('an urgent reminder says which reminder', () => {
  const r = ringRequestFor(
    parsePushData({
      kind: 'reminder',
      alert_id: 'a1',
      type: 'task',
      urgency: 'urgent',
      reminder_count: '2',
      body: 'Go',
    })!,
  );
  assert.equal(r.title, 'Urgent, reminder 2');
  assert.equal(r.type, 'task');
});
