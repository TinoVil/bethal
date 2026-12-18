// Checks the database rules and the deployed functions with two temporary users, then removes everything it made.
// Only runs while nobody has claimed Tino or Jani yet (table people empty), so real data is never touched.
// node tools/test-db.js
const { env } = require('./sb.js');
const E = env(), URL = E.SUPABASE_URL, ANON = E.SUPABASE_ANON_KEY, SVC = E.SUPABASE_SERVICE_KEY;
let pass = 0, fail = 0, skip = 0;
const ok = (c, name, got) => { if (c) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (got !== undefined ? ' -> ' + JSON.stringify(got).slice(0, 300) : '')); } };
const sk = (name, why) => { skip++; console.log('SKIP ' + name + ' (' + why + ')'); };
async function call(method, path, { key = ANON, token, body, prefer, headers = {} } = {}) {
  const r = await fetch(URL + path, { method, headers: Object.assign({ apikey: key, Authorization: 'Bearer ' + (token || key), 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {}, headers), body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
}
const svc = (m, p, o = {}) => call(m, p, Object.assign({ key: SVC }, o));
const tag = 'bethal-test-' + Math.random().toString(36).slice(2, 8);

(async () => {
  const people0 = await svc('GET', '/rest/v1/people?select=who');
  if (!Array.isArray(people0.body) || people0.body.length) { console.log('STOP: table people is not empty (real logins exist). This test only runs before the first real sign-in.'); process.exit(2); }
  const users = [];
  try {
    for (const i of [1, 2]) {
      const email = tag + '-' + i + '@example.com', password = 'T' + Math.random().toString(36).slice(2) + 'x9!';
      const c = await svc('POST', '/auth/v1/admin/users', { body: { email, password, email_confirm: true } });
      if (c.status !== 200) throw new Error('could not make a test user: ' + c.status + ' ' + JSON.stringify(c.body).slice(0, 200));
      const s = await call('POST', '/auth/v1/token?grant_type=password', { body: { email, password } });
      users.push({ id: c.body.id, email, token: s.body.access_token });
    }
    const [A, B] = users; // A will be tino, B jani
    ok(A.token && B.token, 'two temporary users signed in');

    // magic link: the app can sign in with the token from the link (for the iPhone, where the link opens Safari)
    const gl = await svc('POST', '/auth/v1/admin/generate_link', { body: { type: 'magiclink', email: A.email } });
    const link = gl.body.action_link || (gl.body.properties || {}).action_link, hashed = gl.body.hashed_token || (gl.body.properties || {}).hashed_token;
    const tokenInLink = link ? new globalThis.URL(link).searchParams.get('token') : null;
    ok(tokenInLink && tokenInLink === hashed, 'the token in the email link is the hashed token');
    const v = await call('POST', '/auth/v1/verify', { body: { type: 'magiclink', token_hash: tokenInLink } });
    ok(v.status === 200 && !!v.body.access_token, 'a pasted email link signs in the app (verify with token_hash)', v.status);

    // a shared doc made by the service, then visibility
    const shared = { id: tag + '-shared', kind: 'note', data: { title: 'x' } };
    await svc('POST', '/rest/v1/docs', { body: shared });
    const anon = await call('GET', '/rest/v1/docs?select=id&id=like.' + tag + '*');
    ok(Array.isArray(anon.body) && anon.body.length === 0, 'anon reads no docs', anon.body);
    const un = await call('GET', '/rest/v1/docs?select=id&id=like.' + tag + '*', { token: A.token });
    ok(Array.isArray(un.body) && un.body.length === 0, 'unclaimed login reads no docs', un.body);
    const unw = await call('POST', '/rest/v1/docs', { token: A.token, body: { id: tag + '-unw', kind: 'note', data: {} } });
    ok(unw.status >= 400, 'unclaimed login cannot write', unw.status);

    // claim names
    const c1 = await call('POST', '/rest/v1/people', { token: A.token, body: { user_id: A.id, who: 'tino' } });
    ok(c1.status === 201, 'A claims tino', c1);
    const c2bad = await call('POST', '/rest/v1/people', { token: B.token, body: { user_id: B.id, who: 'tino' } });
    ok(c2bad.status >= 400, 'B cannot claim tino as well', c2bad.status);
    const c2x = await call('POST', '/rest/v1/people', { token: B.token, body: { user_id: A.id, who: 'jani' } });
    ok(c2x.status >= 400, 'B cannot claim for another login', c2x.status);
    const c2 = await call('POST', '/rest/v1/people', { token: B.token, body: { user_id: B.id, who: 'jani' } });
    ok(c2.status === 201, 'B claims jani', c2);

    const ra = await call('GET', '/rest/v1/docs?select=id&id=eq.' + shared.id, { token: A.token });
    const rb = await call('GET', '/rest/v1/docs?select=id&id=eq.' + shared.id, { token: B.token });
    ok(ra.body.length === 1 && rb.body.length === 1, 'both read a shared doc');

    // writes stamp the writer
    const w1 = await call('POST', '/rest/v1/docs', { token: B.token, prefer: 'return=representation', body: { id: tag + '-item', kind: 'item', data: { n: 'Milk' }, updated_by: 'tino', created_by: 'tino' } });
    ok(w1.status === 201 && w1.body[0].updated_by === 'jani' && w1.body[0].created_by === 'jani', 'the database sets who wrote it (cannot be faked)', w1.body);
    const w2 = await call('PATCH', '/rest/v1/docs?id=eq.' + tag + '-item', { token: A.token, prefer: 'return=representation', body: { data: { n: 'Milk', done: true } } });
    ok(w2.status === 200 && w2.body[0].updated_by === 'tino' && w2.body[0].created_by === 'jani', 'update keeps the creator, stamps the changer', w2.body);

    // private
    const p1 = await call('POST', '/rest/v1/docs', { token: A.token, body: { id: tag + '-priv', kind: 'explan', owner: 'tino', private: true, data: { shared: false } } });
    ok(p1.status === 201, 'tino writes a private plan', p1);
    const pb = await call('GET', '/rest/v1/docs?select=id&id=eq.' + tag + '-priv', { token: B.token });
    ok(Array.isArray(pb.body) && pb.body.length === 0, 'jani cannot see tino\'s private plan', pb.body);
    const pa = await call('GET', '/rest/v1/docs?select=id&id=eq.' + tag + '-priv', { token: A.token });
    ok(pa.body.length === 1, 'tino sees his private plan');
    const pu = await call('PATCH', '/rest/v1/docs?id=eq.' + tag + '-priv', { token: B.token, prefer: 'return=representation', body: { data: { hacked: true } } });
    ok(Array.isArray(pu.body) && pu.body.length === 0, 'jani cannot change tino\'s private plan', pu.body);
    const pf = await call('POST', '/rest/v1/docs', { token: B.token, body: { id: tag + '-fake', kind: 'explan', owner: 'tino', private: true, data: {} } });
    ok(pf.status >= 400, 'jani cannot write a private doc as tino', pf.status);
    const del = await call('DELETE', '/rest/v1/docs?id=eq.' + tag + '-item', { token: A.token, prefer: 'return=representation' });
    ok(Array.isArray(del.body) && del.body.length === 0, 'rows cannot be really deleted by the app (only marked deleted)', del.body);

    // push subscriptions
    // a real P-256 key, like a browser makes, so the push library gets as far as Google
    const crypto = require('crypto'), ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
    const subA = { endpoint: 'https://fcm.googleapis.com/fcm/send/bethal-fake-test-' + tag, user_id: A.id, who: 'tino', p256dh: ecdh.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') };
    const s1 = await call('POST', '/rest/v1/push_subs', { token: A.token, body: subA });
    ok(s1.status === 201, 'tino saves his own phone', s1);
    const s2 = await call('GET', '/rest/v1/push_subs?select=endpoint', { token: B.token });
    ok(Array.isArray(s2.body) && s2.body.length === 0, 'jani cannot see tino\'s phone', s2.body);
    const s3 = await call('POST', '/rest/v1/push_subs', { token: B.token, body: Object.assign({}, subA, { endpoint: subA.endpoint + '-b', user_id: A.id }) });
    ok(s3.status >= 400, 'jani cannot add a phone for tino', s3.status);

    // ping for the wake-up job
    const pg = await call('POST', '/rest/v1/rpc/ping', { body: {} });
    ok(pg.status === 200, 'wake-up ping works with the public key');

    // functions
    const rNo = await call('POST', '/functions/v1/remind', { body: {} });
    ok(rNo.status === 401, 'remind refuses without the secret', rNo.status);
    const secretsSet = !!E.CRON_SECRET;
    if (secretsSet) {
      const rYes = await call('POST', '/functions/v1/remind', { body: {}, headers: { 'x-cron-secret': E.CRON_SECRET } });
      ok(rYes.status === 200 && typeof rYes.body.due === 'number', 'remind runs with the secret', rYes.body);
      const nt = await call('POST', '/functions/v1/notify', { token: A.token, body: { type: 'test' } });
      ok(nt.status === 200 && nt.body.failed === 1 && /^4\d\d$/.test(String(nt.body.errors[0])), 'notify runs the push library (Google refuses the fake phone with a 4xx)', nt.body);
    } else {
      sk('remind with the secret', 'function secrets not set yet');
      const nt = await call('POST', '/functions/v1/notify', { token: A.token, body: { type: 'test' } });
      console.log('INFO notify without secrets: ' + nt.status + ' ' + JSON.stringify(nt.body).slice(0, 200));
      sk('notify runs the push library', 'function secrets not set yet');
    }
    const nOut = await call('POST', '/functions/v1/notify', { body: { type: 'test' } });
    ok(nOut.status === 401, 'notify refuses without a login', nOut.status);
  } catch (e) { fail++; console.log('FAIL crashed: ' + e.message); }
  finally {
    await svc('DELETE', '/rest/v1/docs?id=like.' + tag + '*');
    await svc('DELETE', '/rest/v1/push_subs?endpoint=like.*' + tag + '*');
    for (const u of users) await svc('DELETE', '/auth/v1/admin/users/' + u.id);
    const left = await svc('GET', '/rest/v1/docs?select=id&id=like.' + tag + '*');
    const ppl = await svc('GET', '/rest/v1/people?select=who');
    const subs = await svc('GET', '/rest/v1/push_subs?select=endpoint');
    ok(left.body.length === 0 && ppl.body.length === 0 && subs.body.length === 0, 'cleaned up: no test docs, no phones, Tino and Jani are free to claim', { left: left.body, ppl: ppl.body, subs: subs.body });
    console.log((fail ? 'FAILED' : 'ALL PASSED') + ': ' + pass + ' passed, ' + fail + ' failed, ' + skip + ' skipped');
    process.exit(fail ? 1 : 0);
  }
})();
