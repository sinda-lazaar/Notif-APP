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
