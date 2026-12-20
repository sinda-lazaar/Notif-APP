// T30: re-send unconfirmed alerts until their reminder limit.
// Called every minute by pg_cron (T32), with the service key only.

import { readServiceAccount, sendFcm } from "../_shared/fcm.ts";
import { type AlertForPush, reminderPush } from "../_shared/push.ts";
import { isServiceRole, serviceClient } from "../_shared/supabase.ts";

// Smallest time between two pushes to the same recipient (data contract, open question 2).
const MIN_INTERVAL = Deno.env.get("REMINDER_MIN_INTERVAL") ?? "1 minute";

type Claimed = { alert_id: string; member_id: string; reminder_count: number; token: string | null };
type AlertRow = AlertForPush & { sender: { full_name: string } | null };

Deno.serve(async (req) => {
  if (!isServiceRole(req)) return Response.json({ error: "service key required" }, { status: 403 });

  const db = serviceClient();
  const { data, error } = await db.rpc("claim_due_reminders", { p_min_interval: MIN_INTERVAL });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const claimed = (data ?? []) as Claimed[];
  const alertIds = [...new Set(claimed.map((c) => c.alert_id))];
  const alerts = new Map<string, AlertRow>();
  if (alertIds.length) {
    const { data: rows } = await db
      .from("alerts")
      .select("id, type, urgency, body, sender:members!alerts_sender_id_fkey(full_name)")
      .in("id", alertIds);
    for (const a of (rows ?? []) as unknown as AlertRow[]) alerts.set(a.id, a);
  }

  const summary = { reminders: claimed.length, sent: 0, failed: 0, without_token: 0 };
  const sa = claimed.some((c) => c.token) ? readServiceAccount() : null;

  await Promise.all(claimed.map(async (c) => {
    const alert = alerts.get(c.alert_id);
    if (!c.token || !alert || !sa) {
      summary.without_token++;
      console.warn(`send-reminders: member ${c.member_id} has no device token (alert ${c.alert_id})`);
      return;
    }
    const result = await sendFcm(sa, reminderPush(c.token, alert, alert.sender?.full_name ?? "", c.reminder_count));
    if (result.ok) {
      summary.sent++;
    } else {
      summary.failed++;
      console.error(`send-reminders: push failed for ${c.member_id}: ${result.status} ${result.error}`);
      if (result.unregistered) await db.from("device_tokens").delete().eq("token", c.token);
    }
  }));

  console.log("send-reminders", JSON.stringify(summary));
  return Response.json(summary);
});
