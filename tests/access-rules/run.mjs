// T27: test the access rules with real accounts, never as admin.
// Run on the DEVELOPMENT project only:  cd tests/access-rules && npm install && npm test
// Every failure must become a bug ticket in ClickUp.

import { createClient } from "@supabase/supabase-js";

const env = (name) => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in tests/access-rules/.env`);
  return v;
};

async function login(prefix) {
  const client = createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email: env(`${prefix}_EMAIL`),
    password: env(`${prefix}_PASSWORD`),
  });
  if (error) throw new Error(`${prefix} cannot log in: ${error.message}`);
  return { client, id: data.user.id };
}

const results = [];
function check(ok, what, detail = "") {
  results.push({ ok, what, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${detail && !ok ? `  (${detail})` : ""}`);
}

async function sendAlert(user, fields, recipientIds) {
  const { data, error } = await user.client.from("alerts").insert(fields).select().single();
  if (error) return { error };
  const fn = await user.client.functions.invoke("send-alert", {
    body: { alert_id: data.id, recipient_ids: recipientIds },
  });
  return { alert: data, error: fn.error };
}

const resp = await login("RESPONSIBLE");
const m1 = await login("MEMBER1");
const m2 = await login("MEMBER2");
const stamp = `T27 test ${new Date().toISOString()}`;

// Setup: the responsible sends A1 to member 1 only.
const a1 = await sendAlert(resp, { type: "task", urgency: "normal", body: `${stamp} A1` }, [m1.id]);
check(!a1.error, "responsible can send a normal alert to member 1", a1.error?.message);

// Member 1 cannot read member 2's alerts or confirmations (T24)
{
  const { data } = await m2.client.from("alerts").select("id").eq("id", a1.alert?.id);
  check(data?.length === 0, "member 2 cannot read an alert sent to member 1");
  const { data: c } = await m2.client.from("confirmations").select("*").eq("alert_id", a1.alert?.id);
  check(c?.length === 0, "member 2 cannot read member 1's confirmation");
  const { data: own } = await m1.client.from("alerts").select("id").eq("id", a1.alert?.id);
  check(own?.length === 1, "member 1 reads the alert sent to them");
}

// A member cannot change someone else's confirmation (T24, T25)
{
  await m2.client.from("confirmations").update({ status: "done" })
    .eq("alert_id", a1.alert?.id).eq("member_id", m1.id);
  await resp.client.from("confirmations").update({ status: "done" })
    .eq("alert_id", a1.alert?.id).eq("member_id", m1.id);
  const { data } = await m1.client.from("confirmations").select("status")
    .eq("alert_id", a1.alert?.id).single();
  check(data?.status === "not_confirmed", "neither member 2 nor the sender can change member 1's answer",
    `status is ${data?.status}`);
  const { error } = await m1.client.from("confirmations").update({ status: "seen" })
    .eq("alert_id", a1.alert?.id).eq("member_id", m1.id);
  check(!error, "member 1 can answer their own confirmation", error?.message);
}

// Urgent alerts (T26)
{
  const { error } = await m1.client.from("alerts")
    .insert({ type: "message", urgency: "urgent", body: `${stamp} forbidden` });
  check(!!error, "a member cannot create an urgent alert");
  const u = await sendAlert(resp, { type: "message", urgency: "urgent", body: `${stamp} urgent` }, [m2.id]);
  check(!u.error, "a responsible can create an urgent alert", u.error?.message);
}

// A sender sees only their own sent alerts and confirmations (T25)
{
  const a3 = await sendAlert(m1, { type: "message", urgency: "normal", body: `${stamp} A3` }, [m2.id]);
  const { data } = await resp.client.from("alerts").select("id").eq("id", a3.alert?.id ?? "");
  check(data?.length === 0, "the responsible cannot read an alert sent by member 1 to member 2");
  const { data: c } = await resp.client.from("confirmations").select("member_id").eq("alert_id", a1.alert?.id);
  check(c?.length === 1, "the sender reads the confirmations of their own alert");
}

// Roles are locked (T26)
{
  await m1.client.from("members").update({ role: "responsible" }).eq("id", m1.id);
  const { data } = await m1.client.from("members").select("role").eq("id", m1.id).single();
  check(data?.role === "member", "a member cannot make themselves responsible", `role is ${data?.role}`);
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
