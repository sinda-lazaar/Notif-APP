// T14: send a test push to a token pasted by hand (from T13).
//
// Call (service key only, never from the app):
//   curl -X POST "$SUPABASE_URL/functions/v1/test-push" \
//     -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
//     -H "Content-Type: application/json" \
//     -d '{"token":"<FCM token>","urgency":"urgent"}'

import { readServiceAccount, sendFcm } from "../_shared/fcm.ts";

function isServiceRole(req: Request): boolean {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const auth = req.headers.get("Authorization") ?? "";
  return !!key && auth === `Bearer ${key}`;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  if (!isServiceRole(req)) return new Response("Service key required", { status: 403 });

  let body: { token?: string; urgency?: string };
  try {
    body = await req.json();
  } catch {
    return new Response("Body must be JSON", { status: 400 });
  }
  if (!body.token) return new Response("token is required", { status: 400 });

  const urgency = body.urgency ?? "normal";
  const result = await sendFcm(readServiceAccount(), {
    token: body.token,
    data: {
      kind: "test",
      urgency,
      body: `Test push from Supabase (${urgency}) at ${new Date().toISOString()}`,
    },
    android: { priority: "HIGH" },
  });

  console.log("test-push result", JSON.stringify(result));
  return Response.json(result, { status: result.ok ? 200 : 502 });
});
