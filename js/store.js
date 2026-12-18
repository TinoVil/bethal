// BETHAL store: every thing is a doc (see CONTRACT.md). Docs are kept on the phone, so BETHAL reads
// and ticks off without signal; changes wait in an outbox and go through when there is signal.
// Live updates from the other phone come in through Supabase Realtime.
// Demo mode (?demo=1&me=tino): no server, example data in this browser only. Used by the tests.

const C = window.BETHAL_CONFIG;
const params = new URLSearchParams(location.search);
export const DEMO = params.get('demo') === '1';
const NS = DEMO ? 'bethal.demo.' : 'bethal.';
const LS = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem(NS + k); } catch { } }
};
export const local = LS;

let sb = null;                      // supabase client
const docs = new Map(Object.entries(LS.get('docs', {})));
let outbox = LS.get('outbox', []);  // [{id, row}] newest last
let since = LS.get('since', null);
let listeners = [];
let channel = null;
export const st = { session: null, me: LS.get('me', null), online: navigator.onLine, syncing: false, ready: false, people: LS.get('people', {}), lastError: null };

export function onChange(f) { listeners.push(f); }
const emit = () => listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } });
const saveDocs = () => LS.set('docs', Object.fromEntries(docs));
const saveOutbox = () => LS.set('outbox', outbox);

export const all = () => [...docs.values()];
export const get = id => { const d = docs.get(id); return d && !d.deleted ? d : null; };
export const pending = () => outbox.length;
const nowIso = () => new Date().toISOString();
export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));

/** Save a doc (new or changed). fields: {id?, kind, data, owner?, private?, deleted?} */
export function put(fields) {
  const id = fields.id || newId();
  const old = docs.get(id);
  const row = {
    id, kind: fields.kind || (old && old.kind), data: fields.data !== undefined ? fields.data : (old ? old.data : {}),
    owner: fields.owner !== undefined ? fields.owner : (old ? old.owner : null),
    private: fields.private !== undefined ? !!fields.private : (old ? old.private : false),
    deleted: !!fields.deleted
  };
  const d = Object.assign({}, old || { created_at: nowIso(), created_by: st.me }, row, { updated_at: nowIso(), updated_by: st.me });
  docs.set(id, d); saveDocs();
  // base: the server's time stamp this change was made on (kept from the first change still waiting); at: when it was made here
  const waiting = outbox.find(o => o.id === id);
  const base = waiting ? waiting.base : (old && !old.local ? old.updated_at : null);
  d.local = true;
  outbox = outbox.filter(o => o.id !== id); outbox.push({ id, row, base, at: nowIso() }); saveOutbox();
  emit(); flush();
  return d;
}
export const remove = id => { const d = docs.get(id); if (d) put({ id, kind: d.kind, data: d.data, owner: d.owner, private: d.private, deleted: true }); };

function merge(row) {
  if (outbox.some(o => o.id === row.id)) return false;   // my own change is still on its way
  docs.set(row.id, row); return true;                     // otherwise the server's copy wins
}

export async function flush() {
  if (DEMO) { outbox = []; saveOutbox(); return; }
  if (!sb || !st.session || !st.me || !navigator.onLine || flush.busy || !outbox.length) return;
  flush.busy = true;
  try {
    while (outbox.length) {
      const o = outbox[0];
      // Did the other phone change or remove it since this change was made? Then the newest edit wins,
      // and something removed is not brought back by an older change.
      if (o.base) {
        const cur = await sb.from('docs').select('*').eq('id', o.id).maybeSingle();
        if (cur.error) { if (keep(cur)) break; }
        else if (cur.data) {
          const s = cur.data, t = Date.parse(s.updated_at), theirs = s.updated_by !== st.me && t > Date.parse(o.base);
          if (theirs && ((s.deleted && !o.row.deleted) || t > Date.parse(o.at || 0))) {
            drop(o); if (!outbox.some(x => x.id === s.id)) { docs.set(s.id, s); saveDocs(); } continue;   // theirs is newer: keep theirs
          }
        }
      }
      const res = await sb.from('docs').upsert(o.row).select().single();
      if (res.error) {
        if (keep(res)) break;                                                  // try again later, change kept
        console.warn('BETHAL: change refused', o.id, res.error.message); st.lastError = 'A change could not be saved (' + res.error.message + ')';
        const refused = LS.get('refused', []); refused.push({ o, why: res.error.message, when: nowIso() }); LS.set('refused', refused.slice(-50));
        drop(o); continue;
      }
      drop(o); st.lastError = null;
      if (res.data &&!outbox.some(x => x.id === res.data.id)) { docs.set(res.data.id, res.data); saveDocs(); }
    }
  } catch (e) { /* offline */ }
  flush.busy = false; emit();
  if (!outbox.length) flushNotify();   // after the dinner answer itself is saved
}
/* take this one change off the list (not simply the first: a new change may have come in while it was sent) */
const drop = o => { outbox = outbox.filter(x => x !== o); saveOutbox(); };
/* Keep the change and try later, unless the server clearly says no for good (a data rule or a bad row).
   No signal, a paused or busy server, or an old login: keep. Login expired: ask for a fresh one. */
function keep(res) {
  const s = res.status || 0, code = (res.error && res.error.code) || '';
  if (s === 401 || code === 'PGRST301' || /JWT/i.test(res.error && res.error.message || '')) { sb.auth.refreshSession().catch(() => { }); return true; }
  if (s === 0 || s === 408 || s === 425 || s === 429 || s >= 500) return true;
  if (/fetch|network|Failed|timeout|Load failed/i.test(res.error && res.error.message || '')) return true;
  return false;   // 400, 403, 404, 409, 422: refused for good (kept in 'refused' on this phone)
}

async function pull() {
  if (DEMO || !sb || !st.session || !st.me || !navigator.onLine) return;
  st.syncing = true;
  try {
    let from = 0, newest = since;
    const after = since ? new Date(new Date(since).getTime() - 5 * 60e3).toISOString() : '1970-01-01T00:00:00Z';
    for (; ;) {
      const { data, error } = await sb.from('docs').select('*').gt('updated_at', after).order('updated_at').range(from, from + 999);
      if (error) throw error;
      data.forEach(r => { merge(r); if (!newest || r.updated_at > newest) newest = r.updated_at; });
      if (data.length < 1000) break; from += 1000;
    }
    since = newest; LS.set('since', since); saveDocs();
  } catch (e) { console.warn('BETHAL: pull', e.message || e); }
  st.syncing = false; emit();
}

function live() {
  if (DEMO || !sb || channel) return;
  channel = sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
    if (p.new && p.new.id) { if (merge(p.new)) { saveDocs(); emit(); } }
  }).subscribe(s => { if (s === 'SUBSCRIBED') pull(); });
}

/* ---------- sign-in ---------- */
export async function init() {
  if (DEMO) {
    st.me = params.get('me') || 'tino'; st.session = { demo: true }; st.people = { tino: true, jani: true };
    if (!docs.size) { const { demoDocs } = await import('./demo.js'); demoDocs().forEach(d => docs.set(d.id, d)); saveDocs(); }
    st.ready = true; emit(); return;
  }
  window.addEventListener('online', () => { st.online = true; emit(); flush().then(pull); });
  window.addEventListener('offline', () => { st.online = false; emit(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { flush().then(pull); } });
  sb = window.supabase.createClient(C.url, C.anon, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'bethal.auth' } });
  sb.auth.onAuthStateChange((ev, session) => {
    const was = !!st.session; st.session = session;
    if (session && !was) afterSignIn();
    if (!session && was) { st.me = null; emit(); }
  });
  const { data } = await sb.auth.getSession();
  st.session = data.session;
  if (st.session && st.me) { st.ready = true; emit(); afterSignIn(); }   // open at once from the phone; catch up in the background
  else if (st.session) await afterSignIn();
  else { st.ready = true; emit(); }
}
async function afterSignIn() {
  try {
    const { data, error } = await sb.from('people').select('user_id, who');
    if (!error) {
      st.people = {}; data.forEach(p => st.people[p.who] = p.user_id); LS.set('people', st.people);
      const mine = data.find(p => p.user_id === st.session.user.id);
      if (mine) { if (st.me !== mine.who) { st.me = mine.who; LS.set('me', st.me); } }
      else { st.me = null; LS.del('me'); }
    }
  } catch (e) { /* offline: keep the cached name */ }
  st.ready = true; emit();
  if (st.me) { live(); healPush(); await flush(); await pull(); }
}
/* Reminders allowed on this phone? Then save the phone again on every open. The server removes a phone
   whose push address died, and iPhones change the address quietly; this brings it back. */
async function healPush() {
  try {
    if (DEMO || !pushSupported() || Notification.permission !== 'granted' || !navigator.onLine) return;
    const reg = await navigator.serviceWorker.ready;
    let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(C.vapid) });
    await savePush(s);
  } catch (e) { console.warn('BETHAL: reminders', e.message || e); }
}
async function savePush(s) {
  const j = s.toJSON();
  const { error } = await sb.from('push_subs').upsert({ endpoint: j.endpoint, user_id: st.session.user.id, who: st.me, p256dh: j.keys.p256dh, auth: j.keys.auth, ua: navigator.userAgent.slice(0, 200) });
  if (error) throw new Error('Could not save this phone for reminders: ' + error.message);
}
export async function sendLink(email) {
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
  if (error) throw error;
}
/** The link from the email, pasted (for an iPhone, where the link opens Safari and not BETHAL) */
export async function useLink(text) {
  const m = String(text).match(/https?:\/\/\S+/); if (!m) throw new Error('That is not a link. Copy the whole link from the email.');
  const u = new URL(m[0].replace(/[)>\].,]+$/, ''));
  const token = u.searchParams.get('token') || u.searchParams.get('token_hash');
  const type = u.searchParams.get('type') || 'magiclink';
  if (!token) throw new Error('This link has no sign-in code. Copy the link from the newest BETHAL email.');
  const { error } = await sb.auth.verifyOtp({ token_hash: token, type: type === 'signup' ? 'email' : type });
  if (error) throw new Error(/expired|invalid/i.test(error.message) ? 'This link has expired or was used already. Send a new one.' : error.message);
}
export async function claim(who) {
  const { error } = await sb.from('people').insert({ user_id: st.session.user.id, who });
  if (error) throw new Error(/duplicate|unique/i.test(error.message) ? (who === 'tino' ? 'Tino' : 'Jani') + ' is taken already.' : error.message);
  await afterSignIn();
}
export async function signOut() {
  if (DEMO) return;
  await unsubscribePush().catch(() => { });
  await sb.auth.signOut();
  ['docs', 'outbox', 'since', 'me', 'people'].forEach(k => LS.del(k)); docs.clear(); outbox = []; since = null;
  location.reload();
}

/* ---------- reminders (Web Push) ---------- */
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function pushState() {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try { const r = await navigator.serviceWorker.getRegistration(); const s = r && await r.pushManager.getSubscription(); return s ? 'on' : Notification.permission === 'granted' ? 'granted' : 'off'; } catch { return 'off'; }
}
export async function subscribePush() {
  if (DEMO) return 'on';
  if (!pushSupported()) throw new Error(isIOS() && !isStandalone() ? 'Open BETHAL from the icon on your home screen first.' : 'This browser cannot show reminders.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Reminders are not allowed. You can allow them in the phone\'s settings for BETHAL.');
  const reg = await navigator.serviceWorker.ready;
  let s = await reg.pushManager.getSubscription();
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(C.vapid) });
  await savePush(s);
  return 'on';
}
async function unsubscribePush() {
  const r = await navigator.serviceWorker.getRegistration(); const s = r && await r.pushManager.getSubscription();
  if (s) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }
}
/** Ask the server to send a message now: {type:'dinner', d, v} | {type:'cheer'} | {type:'test'} */
export async function notify(body) {
  if (DEMO || !sb) return { ok: false, offline: true };
  const later = () => { if (body.type === 'dinner') { const q = LS.get('notifyq', []).filter(x => !(x.body.type === 'dinner' && x.body.d === body.d)); q.push({ body, at: nowIso() }); LS.set('notifyq', q); } return { ok: false, offline: true, queued: body.type === 'dinner' }; };
  if (!navigator.onLine) return later();
  const { data, error } = await sb.functions.invoke('notify', { body });
  if (error) { if (/fetch|network|Failed|Load failed/i.test(error.message || '') || (error.context && error.context.status >= 500)) return later(); throw error; }
  return data;
}
/* dinner messages given without signal: send them when there is signal, if still within 3 hours (only the newest per day) */
async function flushNotify() {
  const q = LS.get('notifyq', []); if (!q.length || !sb || !st.session || !navigator.onLine) return;
  LS.set('notifyq', []);
  for (const x of q) {
    if (Date.now() - Date.parse(x.at) > 3 * 3600e3) continue;
    try { await sb.functions.invoke('notify', { body: x.body }); } catch (e) { /* give up on this one */ }
  }
}
