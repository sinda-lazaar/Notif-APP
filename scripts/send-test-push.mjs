// Sends a test push to one phone through the test-push Edge Function (T14, T46).
// The secret key (sb_secret_...) is read from the SERVICE_KEY variable, never
// written in this file. It goes in both headers, so the call works with the
// deployed function (Authorization) and the current one (apikey).
//
// Usage (PowerShell, from the repository root):
//   $env:SERVICE_KEY="<sb_secret key>"
//   node scripts\send-test-push.mjs <FCM token> [urgent|important|normal]

const url = 'https://vcbbqyzltuprxjfmlqoj.supabase.co/functions/v1/test-push';
const key = (process.env.SERVICE_KEY ?? '').trim();
const [token, urgency = 'urgent'] = process.argv.slice(2);

if (!key) {
  console.error('SERVICE_KEY is not set. Run: $env:SERVICE_KEY="<sb_secret key>"');
  process.exit(1);
}
if (!token) {
  console.error('Usage: node scripts\\send-test-push.mjs <FCM token> [urgent|important|normal]');
  process.exit(1);
}

const res = await fetch(url, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${key}`,
    apikey: key,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ token, urgency }),
});

console.log('Status:', res.status);
console.log('Answer:', await res.text());