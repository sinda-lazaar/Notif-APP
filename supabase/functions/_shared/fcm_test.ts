// Run: deno test supabase/functions
import { assert, assertEquals } from "./test_assert.ts";
import { sendFcm, signJwt } from "./fcm.ts";

async function makeServiceAccount() {
  const pair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );
  const der = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  let bin = "";
  for (const b of der) bin += String.fromCharCode(b);
  const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(bin)}\n-----END PRIVATE KEY-----\n`;
  return {
    sa: { project_id: "p", client_email: "push@p.iam.gserviceaccount.com", private_key: pem },
    publicKey: pair.publicKey,
  };
}

function b64urlDecode(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

Deno.test("the JWT for Google is signed with the service-account key", async () => {
  const { sa, publicKey } = await makeServiceAccount();
  const jwt = await signJwt(sa, 1_700_000_000);
  const [h, c, s] = jwt.split(".");
  const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(c)));
  assertEquals(claims.iss, sa.client_email);
  assertEquals(claims.scope, "https://www.googleapis.com/auth/firebase.messaging");
  assertEquals(claims.exp - claims.iat, 3600);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    publicKey,
    b64urlDecode(s),
    new TextEncoder().encode(`${h}.${c}`),
  );
  assert(valid);
});

Deno.test("a key pasted with escaped newlines still works", async () => {
  const { sa } = await makeServiceAccount();
  const escaped = { ...sa, private_key: sa.private_key.replace(/\n/g, "\\n") };
  const jwt = await signJwt(escaped, 1_700_000_000);
  assertEquals(jwt.split(".").length, 3);
});

Deno.test("a push that cannot reach Google is reported, not thrown", async () => {
  const { sa } = await makeServiceAccount();
  const realFetch = globalThis.fetch;
  globalThis.fetch = () => Promise.reject(new TypeError("network down"));
  try {
    const result = await sendFcm(sa, { token: "t", data: {}, android: { priority: "HIGH" } });
    assertEquals(result, { ok: false, unregistered: false, status: 0, error: "TypeError: network down" });
  } finally {
    globalThis.fetch = realFetch;
  }
});
