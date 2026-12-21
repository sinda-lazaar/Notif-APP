import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatWhen } from '@/lib/format';

const now = new Date('2026-12-20T12:00:00Z');

test('recent times are relative', () => {
  assert.equal(formatWhen('2026-12-20T11:59:40Z', now), 'just now');
  assert.equal(formatWhen('2026-12-20T11:55:00Z', now), '5 min ago');
  assert.equal(formatWhen('2026-12-20T09:00:00Z', now), '3 h ago');
});

test('older times show a date', () => {
  assert.match(formatWhen('2026-12-18T09:00:00Z', now), /18/);
});
