import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

/** Client with the service key: bypasses the access rules. Server use only. */
export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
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

export function isServiceRole(req: Request): boolean {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return !!key && req.headers.get("Authorization") === `Bearer ${key}`;
}
