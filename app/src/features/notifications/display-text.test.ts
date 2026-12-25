import assert from 'node:assert/strict';
import { test } from 'node:test';

import { notificationId, notificationText, targetPath } from '@/features/notifications/display-text';
import { parsePushData } from '@/features/notifications/push-data';

test('an alert notification names the sender and opens the alert', () => {
  const p = parsePushData({
    kind: 'alert',
    alert_id: 'a1',
    urgency: 'important',
    body: 'Hi',
    sender_name: 'Adem',
  })!;
  assert.deepEqual(notificationText(p), { title: 'Alert from Adem', body: 'Hi' });
  assert.equal(targetPath(p), '/confirm?id=a1');
});

test('a reminder says which reminder it is', () => {
  const p = parsePushData({
    kind: 'reminder',
    alert_id: 'a1',
    reminder_count: '2',
    sender_name: 'Adem',
    body: 'Hi',
  })!;
  assert.match(notificationText(p).title, /Reminder 2/);
});

test('the limit-reached notification names the recipient and opens the tracking screen', () => {
  const p = parsePushData({ kind: 'limit_reached', alert_id: 'a9', recipient_name: 'Eya', body: 'Go' })!;
  assert.match(notificationText(p).title, /Eya never answered/);
  assert.equal(targetPath(p), '/tracking/a9');
});

test('two members who never answered give two notifications, a repeated reminder only one', () => {
  const never = (recipient_name: string) =>
    notificationId(parsePushData({ kind: 'limit_reached', alert_id: 'a9', recipient_name })!);
  assert.notEqual(never('Eya'), never('Adem'));
  const reminder = (reminder_count: string) =>
    notificationId(parsePushData({ kind: 'reminder', alert_id: 'a9', reminder_count })!);
  assert.equal(reminder('1'), reminder('2'));
});
