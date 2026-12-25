import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { configResult } from '@/lib/env';
import { fetchWithTimeout } from '@/lib/fetch-with-timeout';

let client: SupabaseClient | null = null;

/**
 * The one Supabase client of the app. Throws if app/.env is incomplete; the
 * root layout shows ConfigErrorScreen before any screen can get here.
 */
export function supabase(): SupabaseClient {
  if (client) return client;
  if (!configResult.ok) {
    throw new Error(`Missing in app/.env: ${configResult.missing.join(', ')}`);
  }
  client = createClient(configResult.config.supabaseUrl, configResult.config.supabaseAnonKey, {
    global: { fetch: fetchWithTimeout },
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  // Refresh the session only while the app is in front.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') client?.auth.startAutoRefresh();
    else client?.auth.stopAutoRefresh();
  });
  return client;
}
