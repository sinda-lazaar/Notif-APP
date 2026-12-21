import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFakeSource } from '@/features/alerts/data/fake';

test('fake alerts come newest first', async () => {
  const list = await createFakeSource().listMyAlerts();
  const times = list.map((a) => a.created_at);
  assert.deepEqual(times, [...times].sort().reverse());
});

test('answering updates the alert and tells listeners', async () => {
  const src = createFakeSource();
  let calls = 0;
  src.subscribeMyAlerts(() => calls++);
  await src.answer('a-meeting', 'yes');
  assert.equal((await src.getMyAlert('a-meeting'))?.my_status, 'yes');
  assert.equal(calls, 1);
});

test('a refusal without a reason is refused', async () => {
  await assert.rejects(createFakeSource().answer('a-task', 'refused', '  '), /reason/);
});
