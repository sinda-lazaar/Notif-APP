/** Fake data only in a development build with EXPO_PUBLIC_USE_FAKE_DATA=true. */
export function chooseSource(isDev: boolean, flag: string | undefined): 'fake' | 'supabase' {
  return isDev && flag === 'true' ? 'fake' : 'supabase';
}
