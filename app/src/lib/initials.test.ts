import assert from 'node:assert/strict';
import { test } from 'node:test';

import { initials, nameIndex } from '@/lib/initials';

test('initials use the first and the last word', () => {
  assert.equal(initials('Rania Ben Ali'), 'RA');
  assert.equal(initials('  amine  '), 'A');
  assert.equal(initials(''), '?');
  assert.equal(initials('أمين بن علي'), 'أع');
});

test('a name always gets the same colour, inside the palette', () => {
  assert.equal(nameIndex('Ines B.', 6), nameIndex('Ines B. ', 6));
  for (const n of ['', 'A', 'Ines B.', 'أمين']) assert.ok(nameIndex(n, 6) >= 0 && nameIndex(n, 6) < 6);
});
