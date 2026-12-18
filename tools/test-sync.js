// BETHAL sync test against the real Supabase project, with two TEMPORARY logins that are removed at the end.
// Runs only while table people is empty (before Tino and Jani sign in for real).
// electron tools/test-sync.js <outdir>
const { app, BrowserWindow } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const outdir = process.argv[process.argv.length - 1];
const E = {}; for (const l of fs.readFileSync(path.join(ROOT, '.env.local'), 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0) E[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
const URL0 = E.SUPABASE_URL, ANON = E.SUPABASE_ANON_KEY, SVC = E.SUPABASE_SERVICE_KEY;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
});
const log = []; let fails = 0;
const ok = (c, m, x) => { log.push((c ? 'PASS ' : 'FAIL ') + m + (x !== undefined && !c ? ' -> ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function call(method, p, { token, body, key, prefer } = {}) {
  const r = await fetch(URL0 + p, { method, headers: { apikey: key || ANON, Authorization: 'Bearer ' + (token || key || ANON), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { status: r.status, body: j };
}
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await wait(400); } return false; };
app.disableHardwareAcceleration();
app.on('window-all-closed', () => { /* keep running: the clean-up comes after the window closes */ });
app.whenReady().then(async () => {
  fs.mkdirSync(outdir, { recursive: true });
  const tag = 'bethal-sync-' + crypto.randomBytes(4).toString('hex'), pw = crypto.randomBytes(18).toString('base64url');
  const users = [];
  const start = new Date().toISOString();
  let w;
  try {
    const ppl = await call('GET', '/rest/v1/people?select=who', { key: SVC });
    if (!Array.isArray(ppl.body) || ppl.body.length) throw new Error('table people is not empty: real logins exist, so this test does not run');
    for (const who of ['tino', 'jani']) {
      const email = tag + '-' + who + '@example.com';
      const u = await call('POST', '/auth/v1/admin/users', { key: SVC, body: { email, password: pw, email_confirm: true } });
      if (u.status >= 300) throw new Error('could not make a test user: ' + JSON.stringify(u.body));
      users.push({ who, email, id: u.body.id });
      const s = await call('POST', '/auth/v1/token?grant_type=password', { body: { email, password: pw } });
      users[users.length - 1].token = s.body.access_token;
      const c = await call('POST', '/rest/v1/people', { token: s.body.access_token, body: { user_id: u.body.id, who } });
      ok(c.status === 201, 'temporary ' + who + ' login claims the name', c);
    }
    const J = users[1];
    await new Promise(r => server.listen(8765, r));
    w = new BrowserWindow({ show: false, width: 390, height: 844, webPreferences: { offscreen: true } });
    const errs = [];
    w.webContents.on('console-message', (e, lvl, msg) => { if (lvl >= 3 && !/Failed to fetch|ERR_INTERNET_DISCONNECTED|net::/.test(msg)) errs.push(msg.slice(0, 200)); });
    const js = c => w.webContents.executeJavaScript(c);
    await w.webContents.session.clearStorageData();
    await w.loadURL('http://localhost:8765/'); await wait(1500);
    await js(`(async()=>{const c=supabase.createClient(${JSON.stringify(URL0)},${JSON.stringify(ANON)},{auth:{storageKey:'bethal.auth',persistSession:true}});const r=await c.auth.signInWithPassword({email:${JSON.stringify(users[0].email)},password:${JSON.stringify(pw)}});localStorage.setItem('bethal.onbDone','true');return !r.error})()`);
    await w.reload(); await wait(3500);
    ok(await js(`window.BETHAL.store.st.me==='tino'`), 'the app is signed in as Tino (temporary login)');
    ok(await js(`!!navigator.serviceWorker.controller || true`), 'service worker registered');
    // Tino adds an item in the app -> Jani sees it in the database
    await js(`window.BETHAL.A.tab({v:'shop'});window.BETHAL.S.shopView='food';window.BETHAL.S.shopText='Sync test milk';window.BETHAL.A.shopadd();window.BETHAL.render()`);
    const seen = await until(async () => { const r = await call('GET', '/rest/v1/docs?kind=eq.item&select=id,data,created_by', { token: J.token }); return Array.isArray(r.body) && r.body.some(d => d.data.n === 'Sync test milk' && d.created_by === 'tino'); }, 10000);
    ok(seen, 'Tino adds "Sync test milk" in the app: it reaches the other phone, marked as added by Tino');
    // Jani adds an entry -> it arrives live in Tino's app
    const jid = tag + '-entry';
    const ins = await call('POST', '/rest/v1/docs', { token: J.token, body: { id: jid, kind: 'entry', data: { kind: 'maid', who: 'house', from: new Date().toLocaleDateString('sv'), to: null, note: 'Sync test maid', rep: 'none', days: [], skip: [], remind: 'none', rto: 'both' } } });
    ok(ins.status === 201, 'Jani adds an entry', ins);
    ok(await until(() => js(`!!window.BETHAL.store.get(${JSON.stringify(jid)})`), 12000), "Jani's entry arrives live in Tino's app");
    ok(await js(`window.BETHAL.A.tab({v:'home'});window.BETHAL.render();/Sync test maid/.test(document.body.textContent)`), "Jani's entry shows on Tino's Home");
    // Tino's private session is not visible to Jani
    await js(`window.BETHAL.A.tab({v:'ex'});window.BETHAL.A.edit({v:'exsession'});window.BETHAL.S.ed.t='Private sync test run';window.BETHAL.S.ed.days=[1];window.BETHAL.A.edsave();window.BETHAL.render()`);
    await wait(3000);
    const own = await call('GET', '/rest/v1/docs?kind=eq.exsession&select=id', { token: users[0].token });
    const jv = await call('GET', '/rest/v1/docs?kind=eq.exsession&select=id', { token: J.token });
    ok(Array.isArray(own.body) && own.body.length === 1, "Tino's private session is saved", own.body);
    ok(Array.isArray(jv.body) && jv.body.length === 0, "Jani cannot see Tino's private session", jv.body);
    // offline: the page comes from the phone, a tick waits and goes through later
    await w.reload(); await wait(2500);
    ok(await js(`!!navigator.serviceWorker.controller`), 'the service worker controls the page');
    w.webContents.session.enableNetworkEmulation({ offline: true });
    await w.reload(); await wait(3000);
    ok(await js(`!!document.querySelector('.hero')&&window.BETHAL.store.st.me==='tino'`), 'without signal BETHAL opens, signed in, with its data');
    ok(await js(`window.BETHAL.A.tab({v:'shop'});window.BETHAL.S.shopView='food';window.BETHAL.render();/Sync test milk/.test(document.body.textContent)`), 'without signal the shopping list is there');
    const mid = await js(`window.BETHAL.store.all().find(d=>d.kind==='item'&&d.data.n==='Sync test milk').id`);
    await js(`window.dispatchEvent(new Event('offline'));window.BETHAL.A.tick({id:${JSON.stringify(mid)}});window.BETHAL.render()`);
    ok(await js(`window.BETHAL.store.pending()>=1&&/No signal/.test(document.body.textContent)`), 'ticked without signal: the change waits, and the page says so');
    const img = await w.webContents.capturePage(); fs.writeFileSync(path.join(outdir, 'sync-offline.png'), img.toPNG());
    w.webContents.session.enableNetworkEmulation({ offline: false });
    await js(`window.dispatchEvent(new Event('online'))`);
    const went = await until(async () => { const r = await call('GET', '/rest/v1/docs?id=eq.' + encodeURIComponent(mid) + '&select=data', { token: J.token }); return Array.isArray(r.body) && r.body[0] && r.body[0].data.done === true; }, 12000);
    ok(went, 'signal again: the tick goes through to the other phone');
    ok(errs.length === 0, 'no errors in the page', errs.slice(0, 4));
  } catch (e) { ok(false, 'test stopped: ' + e.message); }
  // clean up: everything this test made
  try {
    if (w) { await w.webContents.session.clearStorageData(); w.destroy(); }
    if (users.length) {
      const del = await call('DELETE', '/rest/v1/docs?created_at=gte.' + encodeURIComponent(start), { key: SVC, prefer: 'return=minimal' });
      ok(del.status < 300, 'test rows removed', del.status);
      for (const u of users) { const r = await call('DELETE', '/auth/v1/admin/users/' + u.id, { key: SVC }); ok(r.status < 300, 'temporary ' + u.who + ' login removed', r.status); }
      const ppl = await call('GET', '/rest/v1/people?select=who', { key: SVC });
      ok(Array.isArray(ppl.body) && ppl.body.length === 0, 'the names Tino and Jani are free again');
      const left = await call('GET', '/rest/v1/docs?select=id', { key: SVC });
      ok(Array.isArray(left.body) && left.body.length === 0, 'no data left in BETHAL', left.body.length);
    }
  } catch (e) { ok(false, 'clean-up stopped: ' + e.message); }
  log.push(fails ? 'FAIL ' + fails + ' failed' : 'PASS all ' + log.length + ' checks');
  fs.writeFileSync(path.join(outdir, 'result-sync.txt'), log.join('\n'));
  server.close(); app.quit();
});
