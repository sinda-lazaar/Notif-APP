import assert from 'node:assert/strict';
import { test } from 'node:test';

import { answerButtons } from '@/features/alerts/answers';

test('each alert type offers its answers', () => {
  assert.deepEqual(
    answerButtons('meeting').map((b) => b.answer),
    ['yes', 'no'],
  );
  assert.deepEqual(
    answerButtons('task').map((b) => b.answer),
    ['seen', 'done'],
  );
  assert.deepEqual(
    answerButtons('message').map((b) => b.answer),
    ['seen'],
  );
});

test('buttons have readable labels', () => {
  assert.deepEqual(
    answerButtons('meeting').map((b) => b.label),
    ['Yes', 'No'],
  );
});
