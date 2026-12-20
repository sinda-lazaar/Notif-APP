// Reads the app's settings from app/.env (see app/.env.example).
// Expo puts EXPO_PUBLIC_* values into the app at build time. They must be
// read as `process.env.EXPO_PUBLIC_X` literally, not through a variable.

export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export type ConfigResult = { ok: true; config: AppConfig } | { ok: false; missing: string[] };

export function checkConfig(values: Record<string, string | undefined>): ConfigResult {
  const missing = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'].filter(
    (name) => !values[name] || values[name]!.trim() === '',
  );
  if (missing.length > 0) return { ok: false, missing };
  return {
    ok: true,
    config: {
      supabaseUrl: values.EXPO_PUBLIC_SUPABASE_URL!.trim(),
      supabaseAnonKey: values.EXPO_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    },
  };
}

export const configResult: ConfigResult = checkConfig({
  EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
});
