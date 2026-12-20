import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isValidEmail, loginErrorMessage } from '@/features/auth/auth-errors';

test('wrong details give a clear message', () => {
  assert.equal(
    loginErrorMessage({ message: 'Invalid login credentials', status: 400 }),
    'Wrong email or password.',
  );
});

test('network problems are told apart', () => {
  assert.match(loginErrorMessage({ message: 'TypeError: Network request failed' }), /No connection/);
});

test('unknown errors never echo the raw message', () => {
  assert.equal(
    loginErrorMessage({ message: 'secret@x.com password123 rejected' }),
    'Login failed. Try again.',
  );
});

test('email check', () => {
  assert.equal(isValidEmail(' a@b.co '), true);
  assert.equal(isValidEmail('ab.co'), false);
});
