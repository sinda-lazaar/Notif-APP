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

import { androidFor, channelFor } from "./push.ts";

Deno.test("urgent pushes are delivered at once, even when the phone is idle", () => {
  assertEquals(androidFor("urgent"), { priority: "HIGH", ttl: "3600s" });
  assertEquals(alertPush("tok", { ...alert, urgency: "urgent" }, "A").android.priority, "HIGH");
});

Deno.test("important pushes are high priority but may wait up to an hour", () => {
  assertEquals(androidFor("important"), { priority: "HIGH", ttl: "3600s" });
});

Deno.test("normal pushes are normal priority", () => {
  assertEquals(androidFor("normal").priority, "NORMAL");
});

Deno.test("each urgency has its own phone channel", () => {
  assertEquals(
    (["normal", "important", "urgent"] as const).map(channelFor),
    ["alerts-normal", "alerts-important", "alerts-urgent"],
  );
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
