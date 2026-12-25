import assert from 'node:assert/strict';
import { test } from 'node:test';

import { retryUntilDone } from '@/lib/retry';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('tries again after a failure, then stops at the first success', async () => {
  let runs = 0;
  const errors: string[] = [];
  retryUntilDone(
    async () => {
      if (++runs < 3) throw new Error(`no network ${runs}`);
    },
    (e) => errors.push(e.message),
    5,
  );
  await wait(80);
  assert.equal(runs, 3);
  assert.deepEqual(errors, ['no network 1', 'no network 2']);
});

test('stop ends the retries', async () => {
  let runs = 0;
  const stop = retryUntilDone(
    async () => {
      runs++;
      throw new Error('no network');
    },
    () => {},
    5,
  );
  await wait(0);
  stop();
  const before = runs;
  await wait(40);
  assert.equal(runs, before);
});
