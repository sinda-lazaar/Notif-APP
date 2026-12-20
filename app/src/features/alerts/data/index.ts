// Chooses where screens get their data from.
// Fake data only in a development build with EXPO_PUBLIC_USE_FAKE_DATA=true.
// A real-use (release) build always uses Supabase, whatever .env says.

import { chooseSource } from '@/features/alerts/data/choose';
import { createFakeSource } from '@/features/alerts/data/fake';
import type { DataSource } from '@/features/alerts/data/source';
import { createSupabaseSource } from '@/features/alerts/data/supabase-source';

export const data: DataSource =
  chooseSource(__DEV__, process.env.EXPO_PUBLIC_USE_FAKE_DATA) === 'fake'
    ? createFakeSource()
    : createSupabaseSource();

export type { DataSource, Unsubscribe } from '@/features/alerts/data/source';
