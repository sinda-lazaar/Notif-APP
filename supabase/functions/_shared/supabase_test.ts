import { assertEquals } from "./test_assert.ts";
import { isServiceRole, secretKey } from "./supabase.ts";

Deno.test("only the secret key opens the server-only functions", () => {
  const ask = (headers: Record<string, string>) => isServiceRole(new Request("http://x", { headers }));
  Deno.env.delete("SUPABASE_SECRET_KEYS");
  Deno.env.delete("SUPABASE_SERVICE_ROLE_KEY");
  assertEquals(ask({ apikey: "undefined" }), false, "no key set");

  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "old");
  assertEquals(secretKey(), "old");
  Deno.env.set("SUPABASE_SECRET_KEYS", '{"default":"new"}');
  assertEquals(ask({ apikey: "new" }), true);
  assertEquals(ask({ apikey: "wrong" }), false);
  assertEquals(ask({}), false);
});
