import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import { fetchWithTimeout } from '@/lib/fetch-with-timeout';

test('a server that never answers fails after the time limit; a normal answer comes through', async () => {
  const server = createServer((req, res) => {
    if (req.url === '/ok') res.end('hello');
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    assert.equal(await (await fetchWithTimeout(`${url}/ok`, undefined, 2000)).text(), 'hello');
    await assert.rejects(fetchWithTimeout(`${url}/never`, undefined, 50), { name: 'AbortError' });
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
