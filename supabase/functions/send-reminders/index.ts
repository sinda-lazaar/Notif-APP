// T30: re-send unconfirmed alerts until their reminder limit.
// T31: then tell the sender, once per recipient, who never answered.
// Called every minute by pg_cron (T32), with the service key only.

import { readServiceAccount, sendFcm } from "../_shared/fcm.ts";
import { type AlertForPush, limitReachedPush, reminderPush } from "../_shared/push.ts";
import { isServiceRole, serviceClient } from "../_shared/supabase.ts";

// Smallest time between two pushes to the same recipient (data contract, open question 2).
const MIN_INTERVAL = Deno.env.get("REMINDER_MIN_INTERVAL") ?? "1 minute";

type Claimed = { alert_id: string; member_id: string; reminder_count: number; token: string | null };
type AlertRow = AlertForPush & { sender: { full_name: string } | null };
type LimitRow = {
  alert_id: string;
  recipient_id: string;
  recipient_name: string;
  sender_id: string;
  sender_token: string | null;
};

Deno.serve(async (req) => {
  if (!isServiceRole(req)) return Response.json({ error: "service key required" }, { status: 403 });

  const db = serviceClient();
  const { data, error } = await db.rpc("claim_due_reminders", { p_min_interval: MIN_INTERVAL });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const claimed = (data ?? []) as Claimed[];

  const { data: limitData, error: limitError } = await db.rpc("claim_limit_reached", {
    p_min_interval: MIN_INTERVAL,
  });
  if (limitError) console.error("send-reminders: claim_limit_reached failed", limitError.message);
  const limits = (limitData ?? []) as LimitRow[];

  const alertIds = [...new Set([...claimed.map((c) => c.alert_id), ...limits.map((l) => l.alert_id)])];
  const alerts = new Map<string, AlertRow>();
  if (alertIds.length) {
    const { data: rows } = await db
      .from("alerts")
      .select("id, type, urgency, body, sender:members!alerts_sender_id_fkey(full_name)")
      .in("id", alertIds);
    for (const a of (rows ?? []) as unknown as AlertRow[]) alerts.set(a.id, a);
  }

  const summary = {
    reminders: claimed.length,
    sent: 0,
    failed: 0,
    without_token: 0,
    limit_reached: new Set(limits.map((l) => `${l.alert_id}/${l.recipient_id}`)).size,
    senders_told: 0,
  };
  const needsFcm = claimed.some((c) => c.token) || limits.some((l) => l.sender_token);
  const sa = needsFcm ? readServiceAccount() : null;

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

  await Promise.all(limits.map(async (l) => {
    const alert = alerts.get(l.alert_id);
    if (!l.sender_token || !alert || !sa) {
      console.warn(`send-reminders: sender ${l.sender_id} has no device token, limit reached for ${l.recipient_id}`);
      return;
    }
    const result = await sendFcm(sa, limitReachedPush(l.sender_token, alert, l.recipient_name));
    if (result.ok) {
      summary.senders_told++;
    } else {
      console.error(`send-reminders: limit push to sender ${l.sender_id} failed: ${result.status} ${result.error}`);
      if (result.unregistered) await db.from("device_tokens").delete().eq("token", l.sender_token);
    }
  }));

  console.log("send-reminders", JSON.stringify(summary));
  return Response.json(summary);
});
