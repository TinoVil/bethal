// Makes a BETHAL login (if it is not there yet) and a one-time sign-in link, without sending any email.
// For when Supabase's free email limit (about 2 an hour) blocks an invite. The link works once, for 1 hour.
// node tools/make-link.js <email>     (or: tino / jani, once that name is claimed)
// Prints only the link. Do not save the link anywhere; send it straight to the person.
const { env } = require('./sb.js');
const E = env(), URL = E.SUPABASE_URL, SVC = E.SUPABASE_SERVICE_KEY;
const SITE = 'https://tinovil.github.io/bethal/';
let email = String(process.argv[2] || '').trim().toLowerCase();
(async () => {
if (email === 'tino' || email === 'jani') {
  // a person who already claimed a name: take the email from Supabase, so it is never typed
  const p = await fetch(URL + '/rest/v1/people?select=user_id&who=eq.' + email, { headers: { apikey: SVC, Authorization: 'Bearer ' + SVC } }).then(r => r.json());
  if (!p.length) { console.log('Nobody has claimed ' + email + ' yet; give the email instead.'); process.exit(1); }
  const u = await fetch(URL + '/auth/v1/admin/users/' + p[0].user_id, { headers: { apikey: SVC, Authorization: 'Bearer ' + SVC } }).then(r => r.json());
  email = u.email;
}
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.log('Give one email address: node tools/make-link.js name@example.com'); process.exit(1); }
const h = { apikey: SVC, Authorization: 'Bearer ' + SVC, 'Content-Type': 'application/json' };
  const c = await fetch(URL + '/auth/v1/admin/users', { method: 'POST', headers: h, body: JSON.stringify({ email, email_confirm: true }) });
  if (c.ok) console.log('login made');
  else { const t = await c.text(); if (/already|exists|registered/i.test(t)) console.log('login was there already'); else { console.log('FAILED to make the login: ' + c.status + ' ' + t.slice(0, 200)); process.exit(1); } }
  const g = await fetch(URL + '/auth/v1/admin/generate_link', { method: 'POST', headers: h, body: JSON.stringify({ type: 'magiclink', email, redirect_to: SITE }) });
  const j = await g.json().catch(() => ({}));
  const hash = j.hashed_token || (j.properties && j.properties.hashed_token);
  if (!g.ok || !hash) { console.log('FAILED to make the link: ' + g.status + ' ' + JSON.stringify(j).slice(0, 200)); process.exit(1); }
  // points at BETHAL itself, not at Supabase: a WhatsApp preview then only fetches the page and cannot use the link up
  console.log('LINK (one use, 1 hour): ' + SITE + '?token_hash=' + hash + '&type=magiclink');
})();
