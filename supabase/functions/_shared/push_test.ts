import { assertEquals } from "./test_assert.ts";
import { alertPush } from "./push.ts";

const alert = { id: "a1", type: "meeting" as const, urgency: "normal" as const, body: "Meeting at 18:00" };

Deno.test("an alert push follows the data contract", () => {
  const msg = alertPush("tok", alert, "Adem");
  assertEquals(msg.token, "tok");
  assertEquals(msg.data, {
    kind: "alert",
    alert_id: "a1",
    type: "meeting",
    urgency: "normal",
    body: "Meeting at 18:00",
    sender_name: "Adem",
  });
});

Deno.test("every data value is a string (FCM refuses anything else)", () => {
  const msg = alertPush("tok", alert, "Adem");
  for (const v of Object.values(msg.data)) assertEquals(typeof v, "string");
});

Deno.test("a long text is cut to 500 characters", () => {
  const msg = alertPush("tok", { ...alert, body: "x".repeat(2000) }, "A");
  assertEquals(msg.data.body.length, 500);
});

import { androidFor } from "./push.ts";

Deno.test("urgent pushes are delivered at once, even when the phone is idle", () => {
  assertEquals(androidFor("urgent"), { priority: "HIGH", ttl: "3600s" });
  assertEquals(alertPush("tok", { ...alert, urgency: "urgent" }, "A").android.priority, "HIGH");
});

Deno.test("important pushes are high priority but may wait up to an hour", () => {
  assertEquals(androidFor("important"), { priority: "HIGH", ttl: "3600s" });
});

Deno.test("normal pushes are high priority so a backgrounded app receives them", () => {
  assertEquals(androidFor("normal"), { priority: "HIGH", ttl: "86400s" });
});

import { reminderPush } from "./push.ts";

Deno.test("a reminder carries its number and the same alert data", () => {
  const msg = reminderPush("tok", { ...alert, urgency: "urgent" }, "Adem", 2);
  assertEquals(msg.data.kind, "reminder");
  assertEquals(msg.data.reminder_count, "2");
  assertEquals(msg.data.alert_id, "a1");
  assertEquals(msg.android.priority, "HIGH");
});

import { limitReachedPush } from "./push.ts";

Deno.test("the limit-reached push names the alert and the recipient", () => {
  const msg = limitReachedPush("sender-tok", { ...alert, urgency: "urgent" }, "Eya");
  assertEquals(msg.data.kind, "limit_reached");
  assertEquals(msg.data.alert_id, "a1");
  assertEquals(msg.data.recipient_name, "Eya");
  assertEquals(msg.data.body, "Meeting at 18:00");
  assertEquals(msg.android.priority, "HIGH");
});

Deno.test("cutting a long text never leaves half an emoji", () => {
  const msg = alertPush("tok", { ...alert, body: "x".repeat(498) + "😀" + "x".repeat(50) }, "A");
  assertEquals(msg.data.body, "x".repeat(498) + "…");
});

import { groupLimits } from "./push.ts";

Deno.test("the sender gets one push per alert and phone, however many never answered", () => {
  const row = (alert_id: string, recipient_name: string, sender_token: string | null) => ({
    alert_id, recipient_id: recipient_name, recipient_name, sender_token,
    type: "task" as const, urgency: "normal" as const, body: "Go",
  });
  const groups = groupLimits([
    row("a1", "Eya", "phone1"), row("a1", "Eya", "phone2"),
    row("a1", "Sinda", "phone1"), row("a1", "Sinda", "phone2"),
    row("a2", "Eya", "phone1"), row("a3", "Eya", null),
  ]);
  assertEquals(groups.map((g) => [g.alert.id, g.token, g.who]), [
    ["a1", "phone1", "2 members"],
    ["a1", "phone2", "2 members"],
    ["a2", "phone1", "Eya"],
    ["a3", null, "Eya"],
  ]);
});
