import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allowedAreas } from '@/features/auth/roles';

test('not logged in: only the auth screens', () => {
  assert.deepEqual(allowedAreas(false, null), ['auth']);
});

test('logged in but not a member yet: only the auth screens (join)', () => {
  assert.deepEqual(allowedAreas(true, null), ['auth']);
});

test('a member sees the member screens only', () => {
  assert.deepEqual(allowedAreas(true, { role: 'member' }), ['member']);
});

test('a responsible also sees the sender screens', () => {
  assert.deepEqual(allowedAreas(true, { role: 'responsible' }), ['member', 'sender']);
});
