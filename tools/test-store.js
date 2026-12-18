// Tests js/store.js (the outbox, conflicts, refusals, dinner messages without signal) against a pretend server,
// in memory. Touches nothing real, so it can run any time, also now that Tino and Jani use BETHAL.
// node tools/test-store.js
const path = require('path'), { pathToFileURL } = require('url');
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (got !== undefined ? ' -> ' + JSON.stringify(got).slice(0, 300) : '')); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---- the pretend browser ---- */
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.location = { search: '', origin: 'http://x', pathname: '/' };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true, userAgent: 'test' }, configurable: true, writable: true });
globalThis.document = { addEventListener() { }, hidden: false };
globalThis.addEventListener = () => { };
/* ---- the pretend server: docs table with the stamp trigger, and a switch for failures ---- */
const rows = new Map();
const server = { fail: null, notified: [] };   // fail: {status, message, code}
const stamp = (row, who) => { const old = rows.get(row.id); const r = Object.assign({}, old || { created_at: new Date().toISOString(), created_by: who }, row, { updated_at: new Date().toISOString(), updated_by: who }); rows.set(r.id, r); return r; };
const err = () => ({ data: null, error: { message: server.fail.message, code: server.fail.code || '' }, status: server.fail.status });
function table(name) {
  const q = { _f: {}, select() { return q; }, eq(k, v) { q._f[k] = v; return q; }, gt() { return q; }, order() { return q; },
    async range() { return { data: name === 'docs' ? [...rows.values()] : [], error: null, status: 200 }; },
    async maybeSingle() { if (server.fail) return err(); return { data: rows.get(q._f.id) || null, error: null, status: 200 }; },
    upsert(row) { q._row = row; return { select: () => ({ single: async () => server.fail ? err() : { data: stamp(row, 'tino'), error: null, status: 201 } }) }; },
    then(res) { res(name === 'people' ? { data: [{ user_id: 'u-tino', who: 'tino' }], error: null } : { data: [], error: null }); } };
  return q;
}
const fakeSb = {
  from: table,
  auth: { onAuthStateChange() { }, async getSession() { return { data: { session: { user: { id: 'u-tino' } } } }; }, async refreshSession() { return {}; } },
  channel() { const c = { on: () => c, subscribe: () => c }; return c; },
  functions: { async invoke(n, { body }) { if (!navigator.onLine) return { error: { message: 'Failed to fetch' } }; server.notified.push(body); return { data: { sent: 1 }, error: null }; } }
};
globalThis.window = globalThis;
window.BETHAL_CONFIG = { url: 'x', anon: 'x', vapid: 'x' };
window.supabase = { createClient: () => fakeSb };
localStorage.setItem('bethal.me', JSON.stringify('tino'));

(async () => {
  const S = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'store.js')).href);
  await S.init(); await sleep(20);
  const jani = (id, ch) => stamp(Object.assign({}, rows.get(id), ch), 'jani');
  const pull = async () => { for (const r of rows.values()) { if (!S.pending() || true) { } } };   // not needed: tests read rows

  // 1. a normal save goes through
  S.put({ id: 'a', kind: 'item', data: { n: 'Milk' } }); await sleep(20);
  ok(rows.get('a') && rows.get('a').data.n === 'Milk' && S.pending() === 0, 'a change goes to the server');

  // 2. Tino changes it without signal, Jani removes it meanwhile: it stays removed
  S.put({ id: 'b', kind: 'item', data: { n: 'Eggs' } }); await sleep(20);
  navigator.onLine = false; S.put({ id: 'b', kind: 'item', data: { n: 'Eggs (6)' } }); await sleep(5);
  jani('b', { deleted: true }); await sleep(5);
  navigator.onLine = true; await S.flush(); await sleep(10);
  ok(rows.get('b').deleted === true && S.pending() === 0, 'an older offline change does not bring back what the other one removed', rows.get('b'));
  ok(!S.get('b'), 'and this phone shows it removed too');

  // 3. Tino changes offline first, Jani changes later: Jani's newer change stays
  S.put({ id: 'c', kind: 'item', data: { n: 'Bread' } }); await sleep(20);
  navigator.onLine = false; S.put({ id: 'c', kind: 'item', data: { n: 'Bread (Tino)' } }); await sleep(5);
  jani('c', { data: { n: 'Bread (Jani)' } }); await sleep(5);
  navigator.onLine = true; await S.flush(); await sleep(10);
  ok(rows.get('c').data.n === 'Bread (Jani)', 'the newer change wins (Jani\'s, made after Tino\'s offline one)', rows.get('c').data);
  ok(S.get('c').data.n === 'Bread (Jani)', 'and this phone shows the newer one');

  // 4. Jani changes first, Tino changes offline later: Tino's newer change goes through
  S.put({ id: 'd', kind: 'item', data: { n: 'Rice' } }); await sleep(20);
  jani('d', { data: { n: 'Rice (Jani)' } }); await sleep(5);
  navigator.onLine = false; S.put({ id: 'd', kind: 'item', data: { n: 'Rice (Tino)' } }); await sleep(5);
  navigator.onLine = true; await S.flush(); await sleep(10);
  ok(rows.get('d').data.n === 'Rice (Tino)', 'a newer offline change still goes through', rows.get('d').data);

  // 5. Tino removes and puts it back himself: his own changes are never blocked
  S.remove('a'); await sleep(20); S.put({ id: 'a', kind: 'item', data: { n: 'Milk' }, deleted: false }); await sleep(20);
  ok(rows.get('a').deleted === false, 'removing and putting back your own item works');

  // 6. server busy or paused: the change waits
  server.fail = { status: 503, message: 'Service Unavailable' };
  S.put({ id: 'e', kind: 'item', data: { n: 'Tea' } }); await sleep(20);
  ok(S.pending() === 1 && !rows.has('e'), 'a busy or paused server: the change waits on the phone');
  server.fail = { status: 401, message: 'JWT expired', code: 'PGRST301' }; await S.flush(); await sleep(10);
  ok(S.pending() === 1, 'an expired login: the change waits');
  server.fail = null; await S.flush(); await sleep(10);
  ok(S.pending() === 0 && rows.get('e').data.n === 'Tea', 'and goes through when the server is back');

  // 7. refused for good: dropped, but said, and kept on the phone
  server.fail = { status: 403, message: 'new row violates row-level security policy', code: '42501' };
  S.put({ id: 'f', kind: 'item', data: { n: 'Secret' } }); await sleep(20);
  ok(S.pending() === 0 && /could not be saved/.test(S.st.lastError || ''), 'a refused change is not kept forever, and the app says so', S.st.lastError);
  ok(JSON.parse(localStorage.getItem('bethal.refused') || '[]').some(x => x.o.id === 'f'), 'the refused change is kept on this phone for checking');
  server.fail = null; S.put({ id: 'g', kind: 'item', data: { n: 'Salt' } }); await sleep(20);
  ok(!S.st.lastError, 'the message goes away after the next good save');

  // 8. a dinner message without signal is sent when there is signal
  navigator.onLine = false;
  const r = await S.notify({ type: 'dinner', d: '2026-12-19', v: 'out' });
  ok(r.queued === true && server.notified.length === 0, 'dinner message without signal waits');
  S.put({ id: 'dinner:2026-12-19:tino', kind: 'dinner', data: { d: '2026-12-19', w: 'tino', v: 'out' } }); await sleep(5);
  navigator.onLine = true; await S.flush(); await sleep(20);
  ok(server.notified.some(b => b.type === 'dinner' && b.v === 'out'), 'and is sent once there is signal', server.notified);

  // 9. a change made while an earlier one is being sent is not lost
  let slow = true; const up = fakeSb.from; fakeSb.from = n => { const t = up(n); const u = t.upsert; t.upsert = row => ({ select: () => ({ single: async () => { if (slow) { slow = false; await sleep(40); } return u(row).select().single(); } }) }); return t; };
  S.put({ id: 'h', kind: 'item', data: { n: 'One' } }); await sleep(10);
  S.put({ id: 'i', kind: 'item', data: { n: 'Two' } }); await sleep(120);
  fakeSb.from = up;
  ok(rows.has('h') && rows.has('i') && S.pending() === 0, 'two quick changes both arrive', { h: rows.has('h'), i: rows.has('i'), pending: S.pending() });

  console.log((fail ? 'FAILED' : 'ALL PASSED') + ': ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
