import assert from 'node:assert/strict';
import { test } from 'node:test';

import { deliveryResult } from '@/features/alerts/delivery';

test('the sender is told how many phones got the alert, and who did not', () => {
  assert.deepEqual(deliveryResult({ recipients: 3, sent: 3, failed: 0, without_token: 0 }), {
    ok: true,
    text: 'Alert sent to 3 phone(s).',
  });
  assert.deepEqual(deliveryResult({ recipients: 40, sent: 37, failed: 1, without_token: 2 }), {
    ok: true,
    text: 'Alert sent to 37 phone(s). 1 phone(s) could not be reached, 2 member(s) without a registered phone.',
  });
});

test('an alert that reached no phone is not a success', () => {
  assert.equal(deliveryResult({ recipients: 40, sent: 0, failed: 40, without_token: 0 }).ok, false);
});

test('sending again when everyone has answered is not a failure', () => {
  assert.equal(deliveryResult({ recipients: 0, sent: 0, failed: 0, without_token: 0 }).ok, true);
});
