import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parsePushData, shouldRing } from '@/features/notifications/push-data';

test('an urgent alert push is read and rings', () => {
  const p = parsePushData({
    kind: 'alert',
    alert_id: 'a1',
    type: 'task',
    urgency: 'urgent',
    body: 'Go',
    sender_name: 'A',
  });
  assert.equal(p?.alertId, 'a1');
  assert.equal(shouldRing(p!), true);
});

test('normal and important pushes do not ring', () => {
  assert.equal(shouldRing(parsePushData({ kind: 'alert', urgency: 'important' })!), false);
  assert.equal(shouldRing(parsePushData({ kind: 'alert', urgency: 'normal' })!), false);
});

test('the limit-reached push to the sender never rings', () => {
  assert.equal(shouldRing(parsePushData({ kind: 'limit_reached', urgency: 'urgent' })!), false);
});

test('unknown messages are ignored and bad values fall back safely', () => {
  assert.equal(parsePushData({ kind: 'hack' }), null);
  assert.equal(parsePushData(null), null);
  const p = parsePushData({ kind: 'reminder', urgency: 'loud', reminder_count: 'x' })!;
  assert.equal(p.urgency, 'normal');
  assert.equal(p.reminderCount, 0);
});
