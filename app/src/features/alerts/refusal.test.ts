import assert from 'node:assert/strict';
import { test } from 'node:test';

import { refusalProblem } from '@/features/alerts/refusal';

test('an empty or blank reason cannot be sent', () => {
  assert.ok(refusalProblem(''));
  assert.ok(refusalProblem('   \n '));
});

test('a real reason can be sent', () => {
  assert.equal(refusalProblem('I am at work until 20:00.'), null);
});

test('a reason over 500 characters is refused, like in the database', () => {
  assert.ok(refusalProblem('x'.repeat(501)));
});
