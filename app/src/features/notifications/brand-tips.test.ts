import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GENERIC_TIP, batteryTip } from '@/features/notifications/brand-tips';

test('an unknown or missing brand gets the generic tip', () => {
  assert.equal(batteryTip('SomeBrand'), GENERIC_TIP);
  assert.equal(batteryTip(undefined), GENERIC_TIP);
});
