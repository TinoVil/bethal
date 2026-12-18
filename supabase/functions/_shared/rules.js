// BETHAL shared rules: used by the app (browser) and by the reminder sender (Supabase, Deno).
// Pure functions, no DOM, no network. See CONTRACT.md.
// A copy lives in supabase/functions/_shared/rules.js (tools/copy-shared.js keeps it the same).

export const pad = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const D = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
export const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
export const dow = s => D(s).getDay();
const dayNo = s => { const [a, b, c] = s.split('-').map(Number); return Date.UTC(a, b - 1, c) / 864e5; };

/** Does this entry (data of a kind 'entry' doc) fall on date s? */
export function occurs(e, s) {
  if (!e || !e.from) return false;
  const rep = e.rep || 'none';
  if (rep === 'none') return s >= e.from && s <= (e.to || e.from);
  if (s < e.from) return false;
  if ((e.skip || []).includes(s)) return false;
  if (rep === 'month') return D(s).getDate() === D(e.from).getDate();
  const days = e.days && e.days.length ? e.days : [dow(e.from)];
  if (!days.includes(dow(s))) return false;
  if (rep === '2week') return (weekNo(s) - weekNo(e.from)) % 2 === 0;   // calendar weeks (Monday to Sunday)
  return true;
}
/** Calendar week number, weeks from Monday to Sunday (1 Jan 1970 was a Thursday) */
const weekNo = s => Math.floor((dayNo(s) + 3) / 7);
/** Is s the date a reminder belongs to (each date of a repeat; only the first day of a span) */
export function reminderDay(e, s) {
  if ((e.rep || 'none') === 'none') return s === e.from;
  return occurs(e, s);
}
/** docs: array of {id, kind, data, deleted} */
export const live = (docs, kind) => docs.filter(d => d.kind === kind && !d.deleted);
export const entriesOn = (docs, s) => live(docs, 'entry').filter(d => occurs(d.data, s));
export const skippedOn = (docs, s) => live(docs, 'entry').filter(d => (d.data.rep || 'none') !== 'none' && (d.data.skip || []).includes(s) && s >= d.data.from);

/** Dinner answer of w on s: {v:'in'|'out'|null, why} */
export function dinnerOf(docs, s, w) {
  if (entriesOn(docs, s).some(d => d.data.kind === 'away' && d.data.who === w)) return { v: 'out', why: 'Away' };
  const x = docs.find(d => d.id === 'dinner:' + s + ':' + w && !d.deleted);
  if (x && x.data.v) return { v: x.data.v, why: '' };
  const r = live(docs, 'dinrep').find(d => d.data.w === w && d.data.dow === dow(s));
  if (r) return { v: r.data.v, why: (r.data.v === 'out' ? 'Out' : 'In') + ' every ' + DOWL[dow(s)], rep: r.id };
  return { v: null, why: 'Not answered yet' };
}
export const NAMES = { tino: 'Tino', jani: 'Jani', house: 'House' };
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmt = s => { const d = D(s); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };

export function dinnerStatus(docs, s) {
  const t = dinnerOf(docs, s, 'tino'), j = dinnerOf(docs, s, 'jani');
  if (t.v === 'in' && j.v === 'in') return { k: 'together', txt: 'Dinner together' };
  if (t.v === 'out' && j.v === 'out') return { k: 'none', txt: 'Both out, nobody home for dinner' };
  if (t.v === 'in' && j.v === 'out') return { k: 'one', txt: 'Only Tino eats at home' };
  if (j.v === 'in' && t.v === 'out') return { k: 'one', txt: 'Only Jani eats at home' };
  const part = (w, x) => NAMES[w] + ' ' + (x.v === 'in' ? 'is in' : x.why === 'Away' ? 'is away' : x.v === 'out' ? 'is out' : 'has not answered');
  return { k: 'open', txt: part('tino', t) + ' · ' + part('jani', j) };
}

/** The time in a note -> "HH:MM", or null.
 *  Reads "10:30", "17h30", "3:30pm", "7pm", "7 p.m.", and "9.15" (only when there is no time with : or h,
 *  and not a date such as "18.12.2026" or "18/12").
 *  1:00 to 5:59 without am is the afternoon ("Dentist 3:30" is 15:30); write "03:30" or "3:30am" for the night. */
const AP = '\\s*(am|pm|a\\.m\\.|p\\.m\\.)?(?![a-z])';
export function timeInNote(note) {
  const s = String(note || '');
  const pick = (re) => { const m = s.match(re); return m ? { h: m[1], mm: m[2] || '00', ap: m[3] } : null; };
  const t = pick(new RegExp('(?:^|[^\\d.\\/:])([01]?\\d|2[0-3])[:h]([0-5]\\d)(?!\\d)' + AP, 'i'))
    || pick(new RegExp('(?:^|[^\\d.\\/:])(1[0-2]|0?[1-9])()\\s*(am|pm|a\\.m\\.|p\\.m\\.)(?![a-z])', 'i'))
    || pick(new RegExp('(?:^|[^\\d.\\/:])([01]?\\d|2[0-3])\\.([0-5]\\d)(?![\\d]|[.\\/]\\d)' + AP, 'i'));
  if (!t) return null;
  let h = +t.h;
  if (t.ap) { const pm = /^p/i.test(t.ap); if (h <= 12) { if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; } }
  else if (h >= 1 && h <= 5 && !/^0/.test(t.h)) h += 12;
  return pad(h) + ':' + t.mm;
}

export const PROFILE_DEFAULT = { vibe: 'peach', rem: true, eve: true, eveAt: '20:00', dq: true, dqAt: '16:00', list: false, ex: true, war: true };
export function profileOf(docs, w) {
  const p = docs.find(d => d.id === 'profile:' + w && !d.deleted);
  return Object.assign({}, PROFILE_DEFAULT, p ? p.data : {});
}

/** South African wall clock for a UTC Date: {date:'YYYY-MM-DD', time:'HH:MM', min: minutes since midnight} */
export function sast(now) {
  const t = new Date(now.getTime() + 2 * 3600e3);
  const date = t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate());
  return { date, time: pad(t.getUTCHours()) + ':' + pad(t.getUTCMinutes()), min: t.getUTCHours() * 60 + t.getUTCMinutes() };
}
const KN = { away: 'Away', maid: 'Maid', visit: 'Visitors', appt: 'Appointment', other: 'Other' };
const toMin = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const recips = rto => rto === 'both' ? ['tino', 'jani'] : [rto];
const lead = (e) => (e.who === 'house' ? '' : NAMES[e.who] + ': ') + (KN[e.kind] || 'Entry');

/**
 * Every message that is due in the window (now − windowMin, now], South African time.
 * Returns [{key, to:[who], title, body, url, tag, actions?}]. The caller sends each key once.
 * extra: {lastList:{tino:isoTime|null, jani:...}} for the list message.
 */
export function dueMessages(docs, nowUtc, windowMin = 15, extra = {}) {
  const now = sast(nowUtc), today = now.date, tomorrow = add(today, 1), yest = add(today, -1);
  const out = [];
  // a moment (date, HH:MM) is due if it is within the window before now
  const due = (date, hm) => {
    const m = toMin(hm), dm = date === today ? m : date === yest ? m - 1440 : date === tomorrow ? m + 1440 : null;
    return dm !== null && dm <= now.min && dm > now.min - windowMin;
  };
  const prof = { tino: profileOf(docs, 'tino'), jani: profileOf(docs, 'jani') };
  const wants = (w, k) => !!prof[w][k];

  // 1. entry reminders: occurrence dates yesterday..tomorrow (evening reminders are the day before)
  for (const d of live(docs, 'entry')) {
    const e = d.data;
    if (!e.remind || e.remind === 'none') continue;
    for (const s of [yest, today, tomorrow]) {
      if (!reminderDay(e, s)) continue;
      let at, day = s, when;
      if (e.remind === 'evening') { day = add(s, -1); at = '18:00'; when = 'Tomorrow'; }
      else if (e.remind === 'morning') { at = '07:00'; when = 'Today'; }
      else { at = timeInNote(e.note) || '07:00'; when = 'Today' + (timeInNote(e.note) ? ' ' + at : ''); }
      if (!due(day, at)) continue;
      const to = recips(e.rto || 'both').filter(w => wants(w, 'rem'));
      if (!to.length) continue;
      const span = (e.rep || 'none') === 'none' && e.to && e.to !== e.from ? ' (' + fmt(e.from) + ' to ' + fmt(e.to) + ')' : '';
      out.push({ key: 'entry:' + d.id + ':' + s + ':' + e.remind, to, title: when + ': ' + lead(e), body: (e.note || KN[e.kind]) + span, url: './?day=' + s, tag: 'entry-' + d.id });
    }
  }
  // 2. tomorrow summary (yesterday too: a time just before midnight is only seen by the 00:00 run)
  for (const w of ['tino', 'jani']) for (const d0 of [yest, today]) {
    if (!wants(w, 'eve') || !due(d0, prof[w].eveAt)) continue;
    const tm = add(d0, 1), es = entriesOn(docs, tm);
    if (!es.length) continue;
    const st = dinnerStatus(docs, tm);
    out.push({ key: 'tomorrow:' + w + ':' + tm, to: [w], title: 'Tomorrow, ' + fmt(tm), body: es.map(d => (d.data.who === 'house' ? '' : NAMES[d.data.who] + ': ') + (d.data.note || KN[d.data.kind])).join('. ') + '. ' + st.txt + '.', url: './?day=' + tm, tag: 'tomorrow' });
  }
  // 3. dinner tonight?
  for (const w of ['tino', 'jani']) for (const d0 of [yest, today]) {
    if (!wants(w, 'dq') || !due(d0, prof[w].dqAt)) continue;
    const me = dinnerOf(docs, d0, w);
    if (me.v) continue;
    const o = w === 'tino' ? 'jani' : 'tino', x = dinnerOf(docs, d0, o);
    out.push({ key: 'dinnerq:' + w + ':' + d0, to: [w], title: 'Dinner tonight?', body: 'You have not said yet. ' + NAMES[o] + ' is ' + (x.v === 'in' ? 'in' : x.why === 'Away' ? 'away' : x.v === 'out' ? 'out' : 'not answered yet') + '.', url: './?tab=home', tag: 'dinnerq', actions: [{ action: 'in', title: 'In' }, { action: 'out', title: 'Out' }] });
  }
  // 4. list: items the other one added since the last list message (at most once an hour)
  for (const w of ['tino', 'jani']) {
    if (!wants(w, 'list')) continue;
    const o = w === 'tino' ? 'jani' : 'tino';
    const last = extra.lastList && extra.lastList[w] ? new Date(extra.lastList[w]) : new Date(0);
    if (nowUtc - last < 3600e3) continue;
    const since = new Date(Math.max(last.getTime(), nowUtc.getTime() - 3 * 3600e3));
    const added = live(docs, 'item').filter(d => !d.data.done && d.created_by === o && new Date(d.created_at) > since);
    if (!added.length) continue;
    const names = added.map(d => d.data.n), n = live(docs, 'item').filter(d => !d.data.done).length;
    const body = (names.length > 2 ? names.slice(0, 2).join(', ') + ' and ' + (names.length - 2) + ' more' : names.join(' and ')) + '. ' + n + (n === 1 ? ' thing' : ' things') + ' on the list now.';
    out.push({ key: 'list:' + w + ':' + nowUtc.toISOString().slice(0, 13), to: [w], title: NAMES[o] + ' added to the list', body, url: './?tab=shop', tag: 'list', list: true });
  }
  // 5. exercise sessions
  for (const d of live(docs, 'exsession')) {
    const e = d.data, w = d.owner;
    if (!w || !e.remind || !e.at || !wants(w, 'ex')) continue;
    for (const d0 of [yest, today]) {
      if (dow(d0) !== e.dow || !due(d0, e.at)) continue;
      out.push({ key: 'ex:' + d.id + ':' + d0, to: [w], title: 'Exercise: ' + e.t, body: 'Today at ' + e.at + '.', url: './?tab=ex', tag: 'ex-' + d.id });
    }
  }
  // 6. warranties, 30 days before they end, at 09:00
  for (const d of live(docs, 'appliance')) {
    const e = d.data;
    if (!e.remind || !e.until || add(e.until, -30) !== today || !due(today, '09:00')) continue;
    const to = ['tino', 'jani'].filter(w => wants(w, 'war'));
    if (to.length) out.push({ key: 'war:' + d.id + ':' + e.until, to, title: 'Warranty ends in a month', body: e.name + ': the warranty ends on ' + fmt(e.until) + '.', url: './?tab=info&info=appl', tag: 'war-' + d.id });
  }
  return out;
}
