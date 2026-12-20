import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chooseSource } from '@/features/alerts/data/choose';

test('fake data only in a development build with the flag on', () => {
  assert.equal(chooseSource(true, 'true'), 'fake');
  assert.equal(chooseSource(true, 'false'), 'supabase');
  assert.equal(chooseSource(true, undefined), 'supabase');
  assert.equal(chooseSource(false, 'true'), 'supabase');
});
