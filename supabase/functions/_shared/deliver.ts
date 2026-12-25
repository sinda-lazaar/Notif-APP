import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

import { type FcmMessage, sendFcm, type ServiceAccount } from "./fcm.ts";

/** Sends one push. Logs a failure and forgets a token that will never work again. Returns true if sent. */
export async function deliver(
  db: SupabaseClient,
  sa: ServiceAccount,
  message: FcmMessage,
  what: string,
): Promise<boolean> {
  const result = await sendFcm(sa, message);
  if (result.ok) return true;
  console.error(`${what} failed: ${result.status} ${result.error}`);
  if (result.unregistered) await db.from("device_tokens").delete().eq("token", message.token);
  return false;
}
