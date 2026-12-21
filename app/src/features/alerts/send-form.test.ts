import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sendFormProblems } from '@/features/alerts/send-form';

const ok = { type: 'task' as const, body: 'Bring chairs', recipientIds: ['m1'], urgency: 'normal' as const };

test('a complete form has no problem', () => {
  assert.deepEqual(sendFormProblems(ok), {});
});

test('every missing field is named', () => {
  const p = sendFormProblems({ type: null, body: '  ', recipientIds: [], urgency: null });
  assert.deepEqual(Object.keys(p).sort(), ['body', 'recipientIds', 'type', 'urgency']);
});

test('a text over 2000 characters is refused, like in the database', () => {
  assert.ok(sendFormProblems({ ...ok, body: 'x'.repeat(2001) }).body);
});

import { urgencyOptions } from '@/features/alerts/send-form';

test('only a responsible gets the urgent option', () => {
  assert.deepEqual(urgencyOptions(true), ['normal', 'important', 'urgent']);
  assert.deepEqual(urgencyOptions(false), ['normal', 'important']);
});
