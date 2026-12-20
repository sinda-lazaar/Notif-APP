import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkConfig } from '@/lib/env';

test('both values present: config is ok', () => {
  const r = checkConfig({
    EXPO_PUBLIC_SUPABASE_URL: ' https://x.supabase.co ',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'k',
  });
  assert.deepEqual(r, { ok: true, config: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'k' } });
});

test('missing or blank values are listed', () => {
  const r = checkConfig({ EXPO_PUBLIC_SUPABASE_URL: '  ' });
  assert.deepEqual(r, { ok: false, missing: ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'] });
});
