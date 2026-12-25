import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadMember, type MemberStore } from '@/features/auth/load-member';
import type { Member } from '@/types/contract';

const eya: Member = { id: 'eya', full_name: 'Eya', role: 'member', created_at: '2026-12-01T00:00:00Z' };
const offline = async () => {
  throw new Error('Network request failed');
};

function storeWith(saved: Member | null): MemberStore & { saved: Member | null } {
  return {
    saved,
    async read() {
      return this.saved;
    },
    async write(member) {
      this.saved = member;
    },
  };
}

test('a network error at start keeps the member', async () => {
  assert.deepEqual(await loadMember(offline, storeWith(eya), 'eya'), eya);
  assert.deepEqual(await loadMember(offline, storeWith(eya), null), eya);
});

test("a network error never shows another account's member", async () => {
  assert.equal(await loadMember(offline, storeWith(eya), 'someone-else'), null);
});

test('an account the server does not know as a member is not a member', async () => {
  const store = storeWith(eya);
  assert.equal(await loadMember(async () => null, store, 'eya'), null);
  assert.equal(store.saved, null);
});

test('the member from the server is saved for the next start', async () => {
  const store = storeWith(null);
  await loadMember(async () => eya, store, 'eya');
  assert.deepEqual(store.saved, eya);
});
