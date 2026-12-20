import assert from 'node:assert/strict';
import { test } from 'node:test';

import { joinErrorMessage } from '@/features/auth/join-errors';

test('each join error has its own clear message', () => {
  assert.match(joinErrorMessage({ message: 'invalid_code' }), /not valid/);
  assert.match(joinErrorMessage({ message: 'code_already_used' }), /already used/);
  assert.match(joinErrorMessage({ message: 'code_expired' }), /expired/);
  assert.equal(joinErrorMessage({ message: 'weird' }), 'Joining failed. Try again.');
});
