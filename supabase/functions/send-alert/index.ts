// T28: send an alert to its recipients through FCM.
//
// Called by the sender's app right after create_alert saved the alert (T42).
// Deployed with "Verify JWT" off: callerId checks the user.
//   supabase.functions.invoke("send-alert", { body: { alert_id, recipient_ids } })

import { deliver } from "../_shared/deliver.ts";
import { getAccessToken, readServiceAccount } from "../_shared/fcm.ts";
import { alertPush, type AlertForPush } from "../_shared/push.ts";
import { callerId, serviceClient } from "../_shared/supabase.ts";

const json = (body: unknown, status = 200) => Response.json(body, { status });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const caller = await callerId(req);
  if (!caller) return json({ error: "not_logged_in" }, 401);

  let input: { alert_id?: string; recipient_ids?: string[] };
  try {
    input = await req.json();
  } catch {
    return json({ error: "body_must_be_json" }, 400);
  }
  if (!input.alert_id || !Array.isArray(input.recipient_ids)) {
    return json({ error: "alert_id and recipient_ids are required" }, 400);
  }

  const db = serviceClient();

  const { data: targets, error: rpcError } = await db.rpc("start_alert_delivery", {
    p_alert_id: input.alert_id,
    p_recipient_ids: input.recipient_ids,
    p_caller: caller,
  });
  if (rpcError) {
    const status = rpcError.message.includes("not_the_sender") ? 403 : 400;
    return json({ error: rpcError.message }, status);
  }

  const { data: alert } = await db
    .from("alerts")
    .select("id, type, urgency, body, sender:members!alerts_sender_id_fkey(full_name)")
    .eq("id", input.alert_id)
    .single();
  const senderName = (alert as { sender?: { full_name?: string } } | null)?.sender?.full_name ?? "";

  const rows = (targets ?? []) as { member_id: string; token: string | null }[];
  // Read the Firebase credential only when a push is really sent.
  const sa = rows.some((r) => r.token) ? readServiceAccount() : null;
  // Once, before the loop: 40 pushes at the same time would each ask Google for a token.
  if (sa) await getAccessToken(sa);
  const summary = { recipients: new Set(rows.map((r) => r.member_id)).size, sent: 0, failed: 0, without_token: 0 };

  await Promise.all(rows.map(async (row) => {
    if (!row.token || !sa) {
      summary.without_token++;
      console.warn(`send-alert: member ${row.member_id} has no device token (alert ${input.alert_id})`);
      return;
    }
    const message = alertPush(row.token, alert as AlertForPush, senderName);
    if (await deliver(db, sa, message, `send-alert: push for member ${row.member_id}`)) summary.sent++;
    else summary.failed++;
  }));

  return json(summary);
});
