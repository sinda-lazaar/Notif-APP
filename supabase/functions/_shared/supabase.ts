import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

/** The project's secret key. The older service_role key only where there is no secret key yet. */
export function secretKey(): string | undefined {
  return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

/** Client with the secret key: bypasses the access rules. Server use only. */
export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    secretKey()!,
    { auth: { persistSession: false } },
  );
}

/** The logged-in user who called the function, or null. */
export async function callerId(req: Request): Promise<string | null> {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data, error } = await serviceClient().auth.getUser(jwt);
  if (error || !data.user) return null;
  return data.user.id;
}

/** Called with the secret key in the apikey header. */
export function isServiceRole(req: Request): boolean {
  const key = secretKey();
  return !!key && req.headers.get("apikey") === key;
}
