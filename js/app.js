// BETHAL, the house app for Tino and Jani. Pages and actions follow the agreed mockup (round 7);
// the data is real (js/store.js) and the rules are shared with the reminder sender (js/rules.js).
import * as store from './store.js';
import { iso, D, add, dow, occurs, live, entriesOn, skippedOn, dinnerOf, dinnerStatus, profileOf, timeInNote, PROFILE_DEFAULT } from './rules.js';
import { ic, THEMES, scene, hero, setTheme } from './look.js';

/* ================= constants ================= */
const NM = w => ({ tino: 'Tino', jani: 'Jani', house: 'House' })[w] || w;
const KINDS = { away: { name: 'Away', icon: 'plane' }, maid: { name: 'Maid', icon: 'sparkle' }, visit: { name: 'Visitors', icon: 'users' }, appt: { name: 'Appointment', icon: 'clock' }, other: { name: 'Other', icon: 'note' } };
const KDEF = { away: { remind: 'evening', to: 'both' }, maid: { remind: 'evening', to: 'both', who: 'house' }, visit: { remind: 'morning', to: 'both', who: 'house' }, appt: { remind: 'time', to: 'me' }, other: { remind: 'none', to: 'me' } };
const KHELP = { away: 'Away: the evening before, to both of you. Away days count as Out for dinner.', maid: 'the maid: the evening before, to both of you.', visit: 'Visitors: the morning of the day, to both of you.', appt: 'an appointment: at the time, to you. Put the time in the note, for example 10:30.', other: 'Other: no reminder.' };
const KPH = { away: 'Where to, and why', maid: 'For example: 8:00 to 15:00', visit: 'Who is coming', appt: 'What and when, for example Dentist at 10:30', other: 'What it is' };
const REMN = { none: 'No reminder', time: 'At the time', morning: 'Morning of the day', evening: 'Evening before' };
const GROUPS = ['Fruit and vegetables', 'Meat and fish', 'Dairy and eggs', 'Bread and bakery', 'Pantry', 'Cleaning', 'House and garden', 'Other'];
const SHOPS0 = ['Woolworths', 'Checkers', 'Pick n Pay', 'Spar', 'Builders'];
const COMMON = ['Milk', 'Bread', 'Eggs', 'Bananas', 'Butter', 'Cheddar', 'Tomatoes', 'Onions', 'Garlic', 'Lemons', 'Apples', 'Coffee beans', 'Toilet paper', 'Dishwasher tablets', 'Bin bags', 'Olive oil', 'Pasta', 'Rice', 'Chicken breasts', 'Mince', 'Yoghurt', 'Rusks', 'Muesli'];
const GK = [['Fruit and vegetables', /banana|apple|lemon|lime|tomato|onion|garlic|spinach|avocado|butternut|potato|cabbage|coriander|pepper|pak choi|rocket|cucumber|rosemary|carrot|lettuce|mushroom|grape|orange|berr|herb|parsley|basil|ginger/i], ['Meat and fish', /chicken|mince|lamb|hake|fish|beef|bacon|boerewors|pork|steak|salmon|prawn|sausage|ham/i], ['Dairy and eggs', /milk|egg|cheese|cheddar|feta|parmesan|mozzarella|yoghurt|yogurt|butter|cream/i], ['Bread and bakery', /bread|tortilla|pizza base|roll|rusk|bagel|croissant|wrap/i], ['Cleaning', /dishwasher|bin bag|toilet|washing|soap|bleach|sponge|detergent|cleaner|handy andy|domestos/i], ['House and garden', /bulb|soil|batter|light|fertili|seed|plant|charcoal|firewood|gas/i], ['Pantry', /rice|pasta|spaghetti|noodle|oil|coffee|tea|sauce|paste|passata|coconut|flour|sugar|muesli|cereal|salt|spice|stock|tin|can|honey|jam|peanut|vinegar/i]];
const guess = n => { for (const [g, r] of GK) if (r.test(n)) return g; return 'Other'; };
const SAFE = 'Not for log-in details, alarm codes or bank details. Those belong in a safe app made for them.';
const CICONS = [['tool', /plumb|tap|geyser|handy/i], ['bolt', /electric|solar|inverter/i], ['leaf', /garden|pool|tree|lawn/i], ['sparkle', /maid|clean|helper|domestic/i], ['shield', /alarm|armed|security|response|guard/i]];
const cIcon = n => { for (const [i, r] of CICONS) if (r.test(n)) return i; return 'users'; };

/* ================= helpers ================= */
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = n => String(n).padStart(2, '0');
const TODAY = () => iso(new Date());
const fmt = s => { const d = D(s); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
const fmtL = s => { const d = D(s); return DOWL[d.getDay()] + ' ' + d.getDate() + ' ' + MONL[d.getMonth()]; };
const fmtD = s => { const d = D(s); return d.getDate() + ' ' + MON[d.getMonth()]; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const monday = s => add(s, -((dow(s) + 6) % 7));
const weekOf = k => { const m = add(monday(TODAY()), 7 * k); return [0, 1, 2, 3, 4, 5, 6].map(i => add(m, i)); };
const monOf = d => { const x = D(d), t = new Date(); return (x.getFullYear() - t.getFullYear()) * 12 + x.getMonth() - t.getMonth(); };

/* ================= data access ================= */
const me = () => store.st.me;
const other = () => me() === 'tino' ? 'jani' : 'tino';
const ALL = () => { const m = me(); return store.all().filter(d => !(d.private && d.owner && d.owner !== m)); };
const L = k => live(ALL(), k);
const on = s => entriesOn(ALL(), s);
const din = (s, w) => dinnerOf(ALL(), s, w);
const dinStatus = s => dinnerStatus(ALL(), s);
const prof = w => profileOf(ALL(), w || me());
const setProf = (k, v) => { const p = prof(); p[k] = v; store.put({ id: 'profile:' + me(), kind: 'profile', owner: me(), data: p }); };
const mealDoc = id => id ? store.get(id) : null;
const mealName = id => { const m = mealDoc(id); return m ? m.data.name : 'a meal'; };
const planOf = (s, slot) => store.get('plan:' + s + ':' + (slot || 'supper'));
const mealOn = (s, slot) => { const p = planOf(s, slot); return p && p.data.meal && mealDoc(p.data.meal) ? p.data.meal : null; };
const items = () => L('item');
const mealsLib = () => L('meal').sort((a, b) => a.data.name.localeCompare(b.data.name));
const byOf = d => d.updated_by || d.created_by || me();
const addedBy = d => d.created_by || d.updated_by || me();

/* ================= state ================= */
const S = {
  view: 'phone', tab: 'home', sel: TODAY(), mon: 0, smode: 'month', sheet: null, form: null, shopText: '', shopFilter: 'All', shopView: 'house', shopFor: '', nm: null,
  wk: 0, lunch: store.local.get('lunch', false), info: 'contacts', exwho: 'me', editRule: null, ruleText: '', newHead: null, toast: null, mpick: null, wsel: {}, focus: null, dayOpen: false,
  onb: null, onbFrom: '', auth: { step: 'email', email: '', link: '', err: '', busy: false }, ed: null, _fresh: {}, push: 'off'
};
const view = () => innerWidth >= 900 ? 'desk' : 'phone';

/* ================= small parts ================= */
const av = (w, sm) => `<span class="av ${w} ${sm ? 'sm' : ''}">${w === 'house' ? ic('home', sm ? 12 : 15) : NM(w)[0]}</span>`;
function dinCtl(d, w) {
  const x = din(d, w);
  if (w === me() && x.why !== 'Away') return `<div class="din" role="group" aria-label="Dinner"><button class="in ${x.v === 'in' ? 'on' : ''}" data-a="din" data-d="${d}" data-w="${w}" data-v="in">In</button><button class="out ${x.v === 'out' ? 'on' : ''}" data-a="din" data-d="${d}" data-w="${w}" data-v="out">Out</button></div>`;
  if (x.v === 'in') return `<span class="dans in">In</span>`;
  if (x.v === 'out') return `<span class="dans out">Out${x.why ? ' · ' + (x.why === 'Away' ? 'away' : esc(x.why.replace(/^(In|Out) e/, 'e'))) : ''}</span>`;
  return `<span class="dans open">Not answered yet</span>`;
}
function dline(d, mealId) {
  const st = dinStatus(d);
  return `<div class="dline ${st.k}">${st.k === 'together' ? ic('heart', 16, 1) : ic('meal', 16)}<span>${st.txt}${mealId && st.k !== 'none' ? ` · ${esc(mealName(mealId))}` : ''}</span></div>`;
}
const repTxt = e => {
  if (e.rep === 'month') return 'Every month';
  const ds = (e.days && e.days.length ? e.days : [dow(e.from)]).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(x => DOW[x]).join(' and ');
  return e.rep === '2week' ? 'Every 2 weeks on ' + ds : 'Every ' + ds;
};
const remTxt = e => e.remind === 'none' ? 'No reminder' : REMN[e.remind] + (e.remind === 'time' ? ' (' + (timeInNote(e.note) || '07:00') + ')' : '') + ', to ' + (e.rto === 'both' ? 'both' : NM(e.rto));
function entRow(doc, d, full, showWho) {
  const e = doc.data, k = KINDS[e.kind] || KINDS.other, meta = [];
  if (showWho) meta.push(av(e.who, 1) + ' ' + NM(e.who));
  if ((e.rep || 'none') === 'none' && e.to && e.to !== e.from) meta.push(`${fmt(e.from)} to ${fmt(e.to)}`);
  if ((e.rep || 'none') !== 'none') meta.push(ic('rep', 13) + ' ' + repTxt(e));
  if (full) { meta.push(ic('bell', 13) + ' ' + remTxt(e)); meta.push('Added by ' + NM(addedBy(doc))); }
  const acts = full ? `<div class="eacts">${(e.rep || 'none') !== 'none' ? `<button class="mini" data-a="moveone" data-id="${doc.id}" data-d="${d}">Move this date</button><button class="mini" data-a="skip" data-id="${doc.id}" data-d="${d}">Skip this date</button>` : ''}<button class="mini" data-a="entedit" data-id="${doc.id}">Change</button></div>` : '';
  return `<div class="ent"><div class="eico k-${e.kind}">${ic(k.icon, 18)}</div><div class="etext"><div><b>${k.name}</b> · ${esc(e.note)}</div>${meta.length ? `<div class="emeta">${meta.join('<span>·</span>')}</div>` : ''}${acts}</div></div>`;
}
const offl = () => store.st.lastError && store.st.online && !store.pending() && !store.DEMO ? `<div class="offl">${ic('info', 18)}<span>${esc(store.st.lastError)}. Please make that change again.</span></div>` : (!store.st.online || store.pending()) && !store.DEMO ? `<div class="offl">${ic('wifi', 18)}<span>${!store.st.online ? 'No signal. You can read everything and tick off the list.' : 'Sending your changes.'}${store.pending() ? ` ${store.pending()} change${store.pending() > 1 ? 's' : ''} will go through when there is signal.` : ' Changes go through when there is signal.'}</span></div>` : '';
const sw = (on, a, v) => `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-a="${a}" data-v="${v || ''}"></button>`;
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

/* exercise */
const exPlan = w => store.get('explan:' + w);
const exShared = w => { const p = exPlan(w); return !!(p && p.data.shared); };
const sessions = w => (w !== me() && !exShared(w)) ? [] : L('exsession').filter(d => d.owner === w).sort((a, b) => (a.data.at || '').localeCompare(b.data.at || ''));
const sessOn = (w, s) => sessions(w).filter(d => d.data.dow === dow(s));
const exDone = (sid, s) => { const x = store.get('exdone:' + sid + ':' + s); return !!(x && x.data.done); };
function sessRow(doc, s, mine, past) {
  const done = exDone(doc.id, s), miss = !done && past, x = doc.data;
  return `<div class="sess ${done ? 'done' : ''}">${mine ? `<button class="tick ${done ? 'on' : ''}" data-a="extick" data-id="${doc.id}" data-d="${s}" aria-label="Done">${ic('check', 16)}</button>` : `<span class="tick ${done ? 'on' : ''}">${ic('check', 16)}</span>`}<div>${mine ? `<button class="st" data-a="sessedit" data-id="${doc.id}">${esc(x.t)}</button>` : `<div class="st">${esc(x.t)}</div>`}<div class="sa">${esc(x.at || '')}${done ? ' · done' : ''}</div></div>${miss ? '<span class="miss">Not done</span>' : ''}</div>`;
}

/* ================= pages ================= */
function pHome() {
  const m = me(), o = other(), t = TODAY(), tm = add(t, 1);
  const today = on(t), st = dinStatus(t), meal = mealOn(t);
  const maid = today.find(e => e.data.kind === 'maid');
  const myDin = din(t, m).v, oDin = din(t, o).v;
  const sub = (maid ? 'The maid is here today. ' : '') + (st.k === 'together' ? 'You are both in for dinner.' : myDin ? `${NM(o)} ${oDin === 'in' ? 'is in' : oDin === 'out' ? 'is out' : 'has not said'} for dinner.` : `${NM(o)} ${oDin === 'in' ? 'is in' : oDin === 'out' ? 'is out' : 'has not said'} for dinner. Are you in?`);
  const away = []; for (let i = 0; i < 7; i++) on(add(t, i)).filter(e => e.data.kind === 'away').forEach(e => { if (!away.includes(e)) away.push(e); });
  const myS = sessOn(m, t), oS = exShared(o) ? sessOn(o, t) : [];
  const open = items().filter(i => !i.data.done), left = open.length;
  const cards = [
    `<div class="card"><div class="ch"><div class="ctitle">Dinner tonight</div>${st.k === 'together' ? `<span class="tg">${ic('heart', 14, 1)} Together</span>` : ''}</div>
   ${['tino', 'jani'].map(w => `<div class="drow"><span class="who">${av(w)}${NM(w)}${w === m ? ' <span class="you">you</span>' : ''}</span>${dinCtl(t, w)}</div>`).join('')}
   ${dline(t, meal)}</div>`,
    `<div class="card"><div class="ch"><div class="ctitle">At home today</div><button class="mini" data-a="go" data-v="schedule" data-d="${t}">Open the day</button></div>
   ${today.length ? today.map(e => entRow(e, t, false, true)).join('') : '<div class="none">Nothing planned today.</div>'}</div>`,
    `<div class="card"><div class="ch"><div class="ctitle">Tomorrow</div><span class="sub">${fmt(tm)}</span></div>
   ${on(tm).length ? on(tm).map(e => entRow(e, tm, false, true)).join('') : '<div class="none">Nothing planned tomorrow.</div>'}${dline(tm, mealOn(tm))}</div>`,
    `<div class="card"><div class="ch"><div class="ctitle">Away this week</div></div>
   ${away.length ? away.map(e => entRow(e, e.data.from, false, true)).join('') : '<div class="none">Nobody is away this week.</div>'}</div>`,
    `<div class="card"><div class="ch"><div class="ctitle">Exercise today</div><button class="mini" data-a="tab" data-v="ex">Open the plan</button></div>
   ${myS.length ? myS.map(x => sessRow(x, t, true, false)).join('') : '<div class="none">Nothing planned for you today.</div>'}
   ${oS.length ? `<div class="gh" style="margin-top:12px">${NM(o)}, shared</div>` + oS.map(x => sessRow(x, t, false, false)).join('') : ''}</div>`,
    `<div class="card"><div class="ch"><div class="ctitle">Shopping list</div></div>
   <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px"><div><div class="bignum">${left}</div><div class="sub">${left === 1 ? 'thing' : 'things'} to get: ${open.filter(i => i.data.l === 'house').length} household, ${open.filter(i => i.data.l === 'food').length} for meals</div></div><button class="pill small ghost" data-a="tab" data-v="shop">Open the list</button></div></div>`];
  const pill = `<button class="pill cream" data-a="add">${ic('plus', 18)} Add something</button>`;
  const h = hero('home', fmtL(t), `${greet()}, ${NM(m)}`, sub, S.view === 'desk' ? pill : '');
  if (S.view === 'desk') return h + offl() + `<div class="g3"><div class="col">${cards[0] + cards[3]}</div><div class="col">${cards[1] + cards[4]}</div><div class="col">${cards[2] + cards[5]}</div></div>`;
  return h + offl() + cards.join('');
}

function monthCard() {
  const t = new Date(), b = new Date(t.getFullYear(), t.getMonth() + S.mon, 1), y = b.getFullYear(), m = b.getMonth();
  const off = (b.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), n = Math.ceil((off + days) / 7) * 7;
  let cells = '';
  for (let i = 0; i < n; i++) {
    const d = iso(new Date(y, m, 1 - off + i)), inM = D(d).getMonth() === m, es = on(d), tg = dinStatus(d).k === 'together';
    const lab = es.map(e => `${e.data.who === 'house' ? '' : NM(e.data.who) + ' '}${KINDS[e.data.kind].name}`).join(', ') + (tg ? ' · Dinner together' : '');
    const inner = S.view === 'desk'
      ? es.slice(0, 3).map(e => `<span class="ml k-${e.data.kind}">${e.data.who === 'house' ? '' : NM(e.data.who)[0] + ' · '}${KINDS[e.data.kind].name}</span>`).join('') + (es.length > 3 ? `<span class="ml">+${es.length - 3} more</span>` : '')
      : `<div class="mdots">${es.slice(0, 4).map(e => `<i class="md d-${e.data.kind}"></i>`).join('')}</div>`;
    cells += `<button class="mcell ${inM ? '' : 'other'} ${d === TODAY() ? 'today' : ''} ${d === S.sel ? 'sel' : ''}" data-a="sel" data-d="${d}" title="${fmt(d)}${lab ? ': ' + esc(lab) : ''}"><span class="mn">${D(d).getDate()}</span>${tg ? `<span class="mheart">${ic('heart', 11, 1)}</span>` : ''}${inner}</button>`;
  }
  return `<div class="card"><div class="mhead"><button class="arrow" data-a="mon" data-v="-1" aria-label="Previous month">${ic('cl', 18)}</button><div class="ctitle">${MONL[m]} ${y}</div><button class="arrow" data-a="mon" data-v="1" aria-label="Next month">${ic('cr', 18)}</button></div>
 <div class="mgrid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<div class="mdow">${x}</div>`).join('')}${cells}</div>
 <div class="legend">${Object.entries(KINDS).map(([k, v]) => `<span><i class="md d-${k}"></i>${v.name}</span>`).join('')}<span style="color:var(--coralD)">${ic('heart', 12, 1)} Dinner together</span></div></div>`;
}
function listCard() {
  let r = ''; for (let i = 0; i < 21; i++) {
    const d = add(TODAY(), i), es = on(d), st = dinStatus(d);
    r += `<button class="lrow ${d === S.sel && S.view === 'desk' ? 'sel' : ''} ${i === 0 ? 'today' : ''}" data-a="sel" data-d="${d}"><div class="ldate"><div class="ldow">${i === 0 ? 'Today' : DOW[dow(d)]}</div><div class="lnum">${D(d).getDate()}</div></div><div class="lbody">${es.length ? es.map(e => `<span class="kt k-${e.data.kind}">${ic(KINDS[e.data.kind].icon, 13)}${e.data.who === 'house' ? '' : NM(e.data.who) + ' · '}${KINDS[e.data.kind].name}</span>`).join('') : '<span class="none">Nothing planned</span>'}<div class="lmeta ${st.k === 'together' ? 'together' : ''}">${st.k === 'together' ? ic('heart', 12, 1) : ''}${esc(st.txt)}</div></div></button>`;
  }
  return `<div class="card">${r}</div>`;
}
function dinRepLine(d) {
  const x = din(d, me());
  if (x.why === 'Away') return '';
  if (x.rep) return `<div class="skipline">${ic('rep', 14)} ${esc(x.why)}. <button class="mini" data-a="dinrepdel" data-id="${x.rep}">Stop repeating</button></div>`;
  if (x.v) return `<div class="skipline"><button class="mini" data-a="dinrep" data-d="${d}" data-v="${x.v}">${ic('rep', 13)} ${x.v === 'in' ? 'In' : 'Out'} every ${DOWL[dow(d)]}</button></div>`;
  return '';
}
function dayView(d) {
  const sk = skippedOn(ALL(), d), t = TODAY();
  const lab = d === t ? 'Today' : d === add(t, 1) ? 'Tomorrow' : '';
  return `<div class="ch"><div>${lab ? `<div class="clabel">${lab}</div>` : ''}<div class="ctitle">${fmtL(d)}</div></div><button class="pill small ghost" data-a="add" data-d="${d}">${ic('plus', 16)} Add</button></div>
 ${dline(d, mealOn(d))}
 ${['tino', 'jani', 'house'].map(w => {
    const es = on(d).filter(e => e.data.who === w), sk2 = sk.filter(e => e.data.who === w);
    return `<div class="dpart ${w}"><div class="dph"><span class="who">${av(w)}${NM(w)}${w === me() ? ' <span class="you">you</span>' : ''}</span>${w !== 'house' ? `<span class="dgrp">Dinner ${dinCtl(d, w)}</span>` : ''}</div>
  ${w === me() ? dinRepLine(d) : ''}
  ${es.map(e => entRow(e, d, true)).join('')}
  ${sk2.map(e => `<div class="skipline">${ic('rep', 14)} ${KINDS[e.data.kind].name} is skipped on this date. The rest of the repeat stays. <button class="mini" data-a="unskip" data-id="${e.id}" data-d="${d}">Undo</button></div>`).join('')}
  ${!es.length && !sk2.length ? '<div class="none">Nothing planned.</div>' : ''}</div>`;
  }).join('')}`;
}
function pSched() {
  const segs = `<div class="segw"><button class="${S.smode === 'month' ? 'on' : ''}" data-a="smode" data-v="month">Month</button><button class="${S.smode === 'list' ? 'on' : ''}" data-a="smode" data-v="list">Coming days</button></div>`;
  const h = hero('schedule', 'The schedule', 'Who is where', 'Tap a day to open it. Tap In or Out for dinner in your own part.', S.view === 'desk' ? `<button class="pill" data-a="add">${ic('plus', 18)} Add to a day</button>` : '', true);
  const left = S.smode === 'month' ? monthCard() : listCard();
  if (S.view === 'desk') return h + offl() + segs + `<div class="g2"><div class="col">${left}</div><div class="col"><div class="card">${dayView(S.sel)}</div></div></div>`;
  return h + offl() + segs + left;
}
function dayPage() { return `<div class="daypage ${S._fresh.day ? 'anim' : ''}"><div class="dtop"><button class="back" data-a="dayback">${ic('cl', 22)} Back</button><button class="arrow" data-a="daystep" data-v="-1" aria-label="Day before" title="Day before">${ic('cl', 18)}</button><button class="arrow" data-a="daystep" data-v="1" aria-label="Day after" title="Day after">${ic('cr', 18)}</button></div><div class="dbody" id="DB"><div class="card">${dayView(S.sel)}</div></div></div>`; }

/* shopping */
function upcoming() { const r = []; for (let i = 0; i < 8; i++) { const d = add(TODAY(), i), m = mealOn(d); if (m && dinStatus(d).k !== 'none') r.push({ d, m }); } return r; }
const forOf = k => k ? [{ d: k.split('|')[0], m: k.split('|')[1] }] : [];
const forChips = (cur, act) => ['', ...upcoming().map(x => x.d + '|' + x.m)].map(k => `<button class="chip ${(cur || '') === k ? 'on' : ''}" data-a="${act}" data-v="${esc(k)}">${k ? esc(mealName(k.split('|')[1])) + ' · ' + fmt(k.split('|')[0]) : 'General'}</button>`).join('');
function history() {
  const seen = new Set(), out = [];
  store.all().filter(d => d.kind === 'item').sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '')).forEach(d => { const n = d.data.n; if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); } });
  COMMON.forEach(n => { if (!seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); } });
  return out;
}
function sugHTML() {
  const t = S.shopText.trim().toLowerCase();
  const onl = new Set(items().filter(i => !i.data.done).map(i => i.data.n.toLowerCase()));
  const H = history();
  const list = (t ? H.filter(h => h.toLowerCase().includes(t)) : H.slice(0, 8)).filter(h => !onl.has(h.toLowerCase())).slice(0, 6);
  if (!list.length) return t ? `<span class="sl">New item. Press Add to put it on the list.</span>` : '';
  return `<span class="sl">${t ? 'Earlier:' : 'Often:'}</span>` + list.map(h => `<button class="sugc" data-a="sug" data-v="${esc(h)}">${esc(h)}</button>`).join('');
}
const shopsUsed = l => { const s = new Set(items().filter(i => i.data.l === l && i.data.s).map(i => i.data.s)); return [...s].sort(); };
function shopList(compact, v) {
  v = v || S.shopView; const f = compact ? 'All' : S.shopFilter; const allI = items().filter(i => i.data.l === v), vis = allI.filter(i => f === 'All' || i.data.s === f);
  const open = vis.filter(i => !i.data.done), done = vis.filter(i => i.data.done);
  if (!allI.length) return v === 'house'
    ? `<div class="card"><div class="locked">${ic('home', 34)}<div class="ctitle" style="margin-bottom:6px">Nothing for the house</div><div class="sub">Add what the house needs above: cleaning things, bulbs, the garden.</div></div></div>`
    : `<div class="card"><div class="locked">${ic('cart', 34)}<div class="ctitle" style="margin-bottom:6px">No food on the list</div><div class="sub">Add food above, or add the week's meals from the meal plan.</div><button class="pill small ghost" style="margin-top:14px" data-a="tab" data-v="meals">Open the meal plan</button></div></div>`;
  let h = '';
  if (v === 'food') {
    const keys = []; open.forEach(i => { const fr = i.data.for || []; if (fr.length) { const k = fr[0].d + '|' + fr[0].m; if (!keys.includes(k)) keys.push(k); } }); keys.sort();
    keys.forEach(k => { const [d, m] = k.split('|'); const gi = open.filter(i => (i.data.for || []).length && i.data.for[0].d === d && i.data.for[0].m === m); h += `<div class="mgh">${ic('meal', 15)}<b>${esc(mealName(m))}</b><span>${fmt(d)}</span></div>` + gi.map(itemRow).join(''); });
    const gen = open.filter(i => !(i.data.for || []).length); if (gen.length) h += `<div class="mgh">${ic('cart', 15)}<b>General</b><span>not for a meal on the plan</span></div>` + gen.map(itemRow).join('');
  } else GROUPS.forEach(g => { const gi = open.filter(i => (i.data.g || 'Other') === g); if (!gi.length) return; h += `<div class="gh">${g}</div>` + gi.map(itemRow).join(''); });
  if (!open.length) h += `<div class="none">Everything ${f === 'All' ? '' : 'for ' + esc(f) + ' '}is ticked off.</div>`;
  if (done.length && !compact) h += `<div class="trolley"><div class="gh" style="margin:0">In the trolley · ${done.length}</div><button class="mini" data-a="clear">Clear ticked</button></div>` + done.map(itemRow).join('');
  return `<div class="card">${h}</div>`;
}
const itemRow = d => { const i = d.data, fr = i.for || []; return `<button class="item ${i.done ? 'done' : ''}" data-a="tick" data-id="${d.id}"><span class="tick">${ic('check', 16)}</span><span><span class="iname">${esc(i.n)}</span>${i.q ? `<span class="iqty">${esc(i.q)}</span>` : ''}${i.l === 'food' && fr.length > 1 ? `<span class="iqty">· also for ${fr.slice(1).map(x => esc(mealName(x.m))).join(', ')}</span>` : ''}${i.done && i.l === 'food' && fr.length ? `<span class="iqty">· for ${esc(mealName(fr[0].m))}</span>` : ''}</span>${i.s ? `<span class="ishop">${esc(i.s)}</span>` : ''}</button>`; };
function pShop() {
  const left = items().filter(i => !i.data.done).length;
  const h = hero('shop', 'Shopping list', left ? `${left} ${left === 1 ? 'thing' : 'things'} to get` : 'Nothing to get', 'The same list on both phones. Ticked items drop to the bottom.', '', true);
  const v = S.shopView, cnt = s => items().filter(i => !i.data.done && i.data.l === v && (s === 'All' || i.data.s === s)).length, nv = l => items().filter(i => !i.data.done && i.data.l === l).length;
  const tog = `<div class="segw"><button class="${v === 'house' ? 'on' : ''}" data-a="shopv" data-v="house">Household · ${nv('house')}</button><button class="${v === 'food' ? 'on' : ''}" data-a="shopv" data-v="food">Meals · ${nv('food')}</button></div>`;
  const addc = `<div class="card"><div class="addrow"><input class="inp" id="shopIn" data-in="shop" placeholder="${v === 'house' ? 'Add for the house, for example Bin bags' : 'Add food, for example Milk 2 l'}" value="${esc(S.shopText)}" autocomplete="off" enterkeyhint="done"><button class="pill" data-a="shopadd">Add</button></div><div class="sug" id="sug">${sugHTML()}</div>
  ${v === 'food' ? `<div class="fl" style="margin-top:12px">For</div><div class="chips">${forChips(S.shopFor, 'shopfor')}</div>` : ''}</div>`;
  const used = shopsUsed(v);
  const filt = used.length ? `<div class="filt">${['All', ...used].map(s => `<button class="chip ${S.shopFilter === s ? 'on' : ''}" data-a="shopf" data-v="${esc(s)}">${esc(s)} · ${cnt(s)}</button>`).join('')}</div>` : '';
  const note = `<div class="foot">${NM(other())} is not told about every item.${prof(other()).list ? ` ${NM(other())} gets one message an hour at most when you add things.` : ''} Each of you sets this in Settings. To set a shop, use + and Shopping.</div>`;
  return h + offl() + tog + addc + filt + shopList() + note;
}

/* meals */
function pMeals() {
  const wk = weekOf(S.wk), t = TODAY();
  const h = hero('meals', `Week of ${fmtD(wk[0])}`, 'Meal plan', 'Pick a meal for each day. Days where you are both out are left off the list.', `<button class="pill cream" data-a="week">${ic('cart', 18)} Add the week to the list</button>`, true);
  const nav = `<div class="mhead" style="margin:0 2px 10px"><button class="arrow" data-a="wk" data-v="-1" aria-label="Earlier week">${ic('cl', 18)}</button><div class="ctitle" style="font-size:17px">${S.wk === 0 ? 'This week' : S.wk === 1 ? 'Next week' : S.wk === -1 ? 'Last week' : 'Week of ' + fmtD(wk[0])}</div><button class="arrow" data-a="wk" data-v="1" aria-label="Later week">${ic('cr', 18)}</button></div>`;
  const rows = wk.map(d => {
    const m = mealOn(d), st = dinStatus(d), lu = mealOn(d, 'lunch');
    return `<button class="wrow ${d === t ? 'today' : ''} ${st.k === 'none' ? 'skip' : ''}" data-a="mealpick" data-d="${d}"><div class="ldate"><div class="ldow">${DOW[dow(d)]}</div><div class="lnum">${D(d).getDate()}</div></div><div style="flex:1;min-width:0">${S.lunch ? `<div class="wst" style="margin:0 0 2px">Lunch: ${lu ? esc(mealName(lu)) : '–'}</div>` : ''}<div class="mname ${m ? '' : 'empty'}">${m ? esc(mealName(m)) : 'Pick a meal'}</div><div class="wst ${st.k}">${st.k === 'together' ? ic('heart', 12, 1) : ''}${st.k === 'none' ? 'Both out · not added to the list' : esc(st.txt)}</div></div><span class="chev">${ic('cr', 18)}</span></button>`;
  }).join('');
  const card = `<div class="card">${rows}<div class="srow" style="margin-top:6px"><div class="stxt">Show lunch too<small>${S.lunch ? 'Lunch and supper.' : 'Supper only for now.'}</small></div>${sw(S.lunch, 'lunch')}</div></div>`;
  if (S.view === 'desk') return h + offl() + `<div class="g2e"><div class="col">${nav + card}</div><div class="col"><div class="mhead" style="margin:0 2px 10px;height:40px"><div class="ctitle" style="font-size:17px">Shopping list · Meals</div><button class="mini" data-a="shopmeals">Open the list</button></div>${shopList(true, 'food')}</div></div>`;
  return h + offl() + nav + card;
}

/* house rules */
const groupsR = () => L('rulegroup').sort((a, b) => (a.data.sort || 0) - (b.data.sort || 0) || (a.created_at || '').localeCompare(b.created_at || ''));
const rulesOf = g => L('rule').filter(r => r.data.g === g).sort((a, b) => (a.data.sort || 0) - (b.data.sort || 0) || (a.created_at || '').localeCompare(b.created_at || ''));
function seedGroups() {
  if (store.all().some(d => d.kind === 'rulegroup')) return;
  [['kitchen', 'Kitchen'], ['guests', 'Guests'], ['themaid', 'The maid']].forEach(([k, h], i) => store.put({ id: 'rulegroup:' + k, kind: 'rulegroup', data: { h, sort: i + 1 } }));
}
function pRules() {
  seedGroups();
  const h = hero('rules', 'House rules', 'How we do things', 'Either of you can change them. Each rule shows who changed it last.', `<button class="pill cream" data-a="rulespage">${ic('share', 18)} Show as a page</button>`, true);
  const body = groupsR().map(g => `<div class="card"><div class="ch"><div class="ctitle">${esc(g.data.h)}</div><button class="mini" data-a="ruleadd" data-v="${g.id}">Add a rule</button></div>${rulesOf(g.id).map((r, ri) => {
    if (S.editRule === r.id) return `<div class="rule" style="display:block"><textarea class="inp" id="ruleIn" data-in="rule" placeholder="Write the rule">${esc(S.ruleText)}</textarea><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">${r.data.t ? '<button class="mini del" data-a="ruledel">Remove</button>' : ''}<button class="mini" data-a="rulecancel">Cancel</button><button class="pill small" data-a="rulesave">Save rule</button></div></div>`;
    return `<div class="rule"><span class="rn">${ri + 1}</span><div><div class="rt">${esc(r.data.t)}</div><div class="rm">${NM(byOf(r))} · ${fmtD((r.updated_at || '').slice(0, 10) || TODAY())}</div></div><button class="ebtn" data-a="ruleedit" data-v="${r.id}" aria-label="Change this rule" title="Change this rule">${ic('edit', 17)}</button></div>`;
  }).join('') || (S.editRule ? '' : '<div class="none">No rules here yet.</div>')}</div>`);
  const headc = S.newHead !== null
    ? `<div class="card"><div class="fl" style="margin-top:0">New heading</div><input class="inp" id="headIn" data-in="head" placeholder="For example: Garden" value="${esc(S.newHead)}"><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button class="mini" data-a="headcancel">Cancel</button><button class="pill small" data-a="headsave">Save heading</button></div></div>`
    : `<button class="pill small ghost" data-a="headnew" style="margin:2px 0 14px">${ic('plus', 16)} Add a heading</button>`;
  if (S.view === 'desk') { const a = [], b = []; body.forEach((x, i) => (i % 2 ? b : a).push(x)); return h + offl() + `<div class="g2e"><div class="col">${a.join('')}${headc}</div><div class="col">${b.join('')}</div></div>`; }
  return h + offl() + body.join('') + headc;
}
function rulesText() { return 'BETHAL · House rules\n' + groupsR().map(g => '\n' + g.data.h + '\n' + rulesOf(g.id).filter(r => r.data.t).map((r, i) => (i + 1) + '. ' + r.data.t).join('\n')).join('\n'); }
function pageRules() {
  const last = L('rule').map(r => (r.updated_at || '').slice(0, 10)).sort().pop() || TODAY();
  return `<div class="rpage"><div class="pbar"><button class="pill small ghost" data-a="rulesshare">${ic('share', 16)} Share page</button><button class="pill small ghost" data-a="print">Print</button><button class="pill small" data-a="close">Close</button></div><div class="paper"><div class="kick">BETHAL</div><h1>House rules</h1><div class="pm">Updated ${fmtD(last)} ${last.slice(0, 4)}</div>${groupsR().map(g => `<h2>${esc(g.data.h)}</h2><ol>${rulesOf(g.id).filter(r => r.data.t).map(r => `<li>${esc(r.data.t)}</li>`).join('')}</ol>`).join('')}</div></div>`;
}

/* house info */
function applStat(a) {
  const t = TODAY();
  if (!a.until) return ['end', 'No warranty date'];
  if (a.until < t) return ['end', 'Warranty ended ' + fmtD(a.until) + ' ' + a.until.slice(0, 4)];
  const days = Math.round((D(a.until) - D(t)) / 864e5);
  if (days <= 31) return ['amb', 'Ends in ' + (days < 14 ? days + ' days' : Math.round(days / 7) + ' weeks') + (a.remind ? ' · reminder to both' : '')];
  return ['ok', a.remind ? 'Reminder a month before' : 'No reminder'];
}
const monthTxt = ym => { if (!ym) return ''; const [y, m] = ym.split('-'); return MON[+m - 1] + ' ' + y; };
function pInfo() {
  const h = hero('info', 'House info', 'Who to call, what we own', 'The people who work on the house, the appliances and their warranties, and useful notes.', '', true);
  const seg = `<div class="segw"><button class="${S.info === 'contacts' ? 'on' : ''}" data-a="info" data-v="contacts">Contacts</button><button class="${S.info === 'appl' ? 'on' : ''}" data-a="info" data-v="appl">Appliances</button><button class="${S.info === 'notes' ? 'on' : ''}" data-a="info" data-v="notes">Notes</button></div>`;
  const cs = L('contact').sort((a, b) => a.data.name.localeCompare(b.data.name));
  const tel = p => String(p || '').replace(/[^\d+]/g, '');
  const C = `<div class="card">${cs.map(c => `<div class="crow"><span class="cic">${ic(c.data.icon || cIcon(c.data.name), 20)}</span><button class="rowbtn" style="flex:1;min-width:0;display:block" data-a="edit" data-v="contact" data-id="${c.id}"><div style="font-weight:600;font-size:15px">${esc(c.data.name)}</div><div class="sub">${esc(c.data.what || '')}</div></button><div class="cbtns">${c.data.phone ? `<a class="rbtn" href="tel:${tel(c.data.phone)}" title="Call" aria-label="Call">${ic('phone', 18)}</a><a class="rbtn" href="sms:${tel(c.data.phone)}" title="Send a message" aria-label="Send a message">${ic('msg', 18)}</a>` : ''}</div></div>`).join('') || '<div class="none">No contacts yet.</div>'}<button class="pill small ghost" style="margin-top:12px" data-a="edit" data-v="contact">${ic('plus', 16)} Add a contact</button></div><div class="foot">Names and numbers live only in BETHAL.</div>`;
  const as = L('appliance').sort((a, b) => a.data.name.localeCompare(b.data.name));
  const A = `<div class="card">${as.map(a => { const [k, txt] = applStat(a.data); return `<button class="crow rowbtn" data-a="edit" data-v="appliance" data-id="${a.id}"><span class="cic">${ic('box', 20)}</span><div style="flex:1"><div style="font-weight:600;font-size:15px">${esc(a.data.name)}</div><div class="sub">${a.data.bought ? 'Bought ' + monthTxt(a.data.bought) + ' · ' : ''}${a.data.until ? 'Warranty to ' + fmtD(a.data.until) + ' ' + a.data.until.slice(0, 4) : ''}</div><span class="stat ${k}">${txt}</span></div></button>`; }).join('') || '<div class="none">No appliances yet.</div>'}<button class="pill small ghost" style="margin-top:12px" data-a="edit" data-v="appliance">${ic('plus', 16)} Add an appliance</button></div>`;
  const ns = L('note').sort((a, b) => a.data.title.localeCompare(b.data.title));
  const N = `<div class="warn">${ic('lock', 18)}<span><b>${SAFE.split('. ')[0]}.</b> ${SAFE.split('. ')[1]}</span></div><div class="card">${ns.map(n => `<button class="crow rowbtn" style="align-items:flex-start" data-a="edit" data-v="note" data-id="${n.id}"><span class="cic">${ic('note', 20)}</span><div style="flex:1"><div style="font-weight:600;font-size:15px">${esc(n.data.title)}</div><div class="sub" style="white-space:pre-line">${esc(n.data.text)}</div></div></button>`).join('') || '<div class="none">No notes yet.</div>'}<button class="pill small ghost" style="margin-top:12px" data-a="edit" data-v="note">${ic('plus', 16)} Add a note</button></div>`;
  return h + offl() + seg + (S.info === 'contacts' ? C : S.info === 'appl' ? A : N);
}

/* exercise */
function pEx() {
  const m = me(), o = other(), who = S.exwho === 'me' ? m : o, mine = who === m, wk = weekOf(0), t = TODAY();
  const h = hero('ex', 'Exercise', 'This week', 'Each plan is your own. Share it, and the other one can see your ticks.', '', true);
  const seg = `<div class="segw"><button class="${S.exwho === 'me' ? 'on' : ''}" data-a="exwho" data-v="me">My plan</button><button class="${S.exwho === 'other' ? 'on' : ''}" data-a="exwho" data-v="other">${NM(o)}'s plan</button></div>`;
  if (!mine && !exShared(o)) return h + offl() + seg + `<div class="card"><div class="locked">${ic('lock', 34)}<div class="ctitle" style="margin-bottom:6px">${NM(o)}'s plan is private</div><div class="sub">You see it here when ${o === 'jani' ? 'she' : 'he'} shares it.</div></div></div>`;
  const allS = wk.flatMap(d => sessOn(who, d).map(x => [x, d])), dn = allS.filter(([x, d]) => exDone(x.id, d)).length;
  const shared = exShared(who);
  const top = `<div class="card">${mine ? `<div class="privrow"><div style="flex:1"><div style="font-weight:600;font-size:15px">${shared ? 'Shared' : 'Private'}</div><div class="sub">${shared ? `${NM(o)} sees your plan and your ticks.` : 'Only you see this plan.'}</div></div>${sw(shared, 'exshare')}</div>` : `<div class="privrow"><div style="flex:1"><div style="font-weight:600;font-size:15px">${NM(o)} shares this plan</div><div class="sub">You see the ticks. You cannot change it.</div></div><button class="pill small" data-a="cheer">${ic('heart', 15, 1)} Cheer ${NM(o)} on</button></div>`}
  <div class="sub" style="margin-top:14px"><b>${dn} of ${allS.length}</b> sessions done this week</div><div class="prog"><i style="width:${allS.length ? Math.round(dn / allS.length * 100) : 0}%"></i></div></div>`;
  const rows = `<div class="card">${wk.map(d => {
    const ss = sessOn(who, d);
    return `<div class="exrow ${d === t ? 'today' : ''}"><div class="ldate"><div class="ldow">${DOW[dow(d)]}</div><div class="lnum">${D(d).getDate()}</div></div><div style="flex:1">${ss.length ? ss.map(x => sessRow(x, d, mine, d < t)).join('') : '<div class="none">Rest day</div>'}</div></div>`;
  }).join('')}
  ${mine ? `<button class="pill small ghost" style="margin-top:12px" data-a="edit" data-v="exsession">${ic('plus', 16)} Add a session</button><div class="foot" style="margin:10px 0 0">Tap a session to change it. Reminders for your sessions go only to you.</div>` : ''}</div>`;
  if (S.view === 'desk') return h + offl() + seg + `<div class="g2"><div class="col">${rows}</div><div class="col">${top}</div></div>`;
  return h + offl() + seg + top + rows;
}

/* settings */
function pSettings() {
  const m = me(), o = other(), s = prof();
  const h = hero('settings', 'Settings', 'Reminders and you', `Signed in as ${NM(m)}. Each of you sets your own reminders.`, '', true);
  const row = (k, t, sm, time) => `<div class="srow"><div class="stxt">${t}<small>${sm}</small></div>${time ? `<input class="tinp" type="time" data-time="${time}" value="${esc(s[time])}" aria-label="Time">` : ''}${sw(s[k], 'set', k)}</div>`;
  const r = `<div class="card"><div class="ch"><div class="ctitle">Notifications to you</div></div>
  ${row('rem', 'Reminders for entries', 'As set on each entry')}
  ${row('eve', 'Tomorrow, each evening', 'One message with what is on tomorrow', 'eveAt')}
  ${row('dq', 'Dinner tonight?', 'Asked in the afternoon if you have not answered, with In and Out on the message', 'dqAt')}
  ${row('list', `${NM(o)} added to the list`, 'Once an hour at most')}
  ${row('ex', 'Exercise reminders', 'For your own sessions')}
  ${row('war', 'Warranties', 'A month before one ends')}</div>`;
  const desk = S.view === 'desk', ios = store.isIOS(), stand = store.isStandalone();
  const pstat = S.push === 'on' ? '<span class="stat ok">On</span>' : S.push === 'denied' ? '<span class="stat amb">Blocked</span>' : `<button class="pill small ghost" data-a="pushon">Allow</button>`;
  const psub = S.push === 'on' ? (desk ? 'Reminders also come in this browser.' : 'Allowed on this phone.') : S.push === 'denied' ? 'Blocked. Allow BETHAL in the phone\'s settings.' : S.push === 'unsupported' ? (ios && !stand ? 'Open BETHAL from the home screen icon first (iOS 16.4 or newer).' : 'This browser cannot show reminders.') : desk ? 'Off. Reminders still come on your phone.' : 'Off. Tap Allow.';
  const dev = `<div class="card"><div class="ch"><div class="ctitle">${desk ? 'This computer' : ios ? 'This iPhone' : 'This phone'}</div></div>
  <div class="srow"><div class="stxt">Notifications${desk ? ' in this browser' : ''}<small>${psub}</small></div>${S.push === 'unsupported' ? '' : pstat}</div>
  ${S.push === 'on' ? `<div class="srow"><div class="stxt">Send a test reminder<small>It should arrive in a few seconds.</small></div><button class="mini" data-a="pushtest">Send</button></div>` : ''}
  ${desk ? '' : `<div class="srow"><div class="stxt">On the home screen<small>${stand ? 'Opened from the home screen.' : ios ? 'Add it from Safari. Needs iOS 16.4 or newer.' : 'Add it from Chrome.'}</small></div><button class="mini" data-a="howinst">How</button></div>`}
  <div class="srow"><div class="stxt">Signed in as ${NM(m)}<small>This ${desk ? 'browser' : 'phone'} stays signed in.</small></div><button class="mini" data-a="signout">Sign out</button></div></div>`;
  const vibe = s.vibe || 'peach';
  const thc = `<div class="card"><div class="ch"><div class="ctitle">Colour</div></div><div class="thpick">${Object.entries(THEMES).map(([k, t]) => `<button class="thopt ${vibe === k ? 'on' : ''}" data-a="theme" data-v="${k}" aria-pressed="${vibe === k}"><span class="thumb">${scene('home', k)}</span><span class="thname">${vibe === k ? ic('check', 14) : ''}${t.name}</span><span class="thdots">${t.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`).join('')}</div><div class="help">Only for you: ${NM(o)} keeps ${o === 'jani' ? 'her' : 'his'} own colour. The layout is the same in all three. It is the same on your phone and computer.</div></div>`;
  if (desk) return h + offl() + `<div class="g2e"><div class="col">${thc}${r}</div><div class="col">${dev}</div></div>`;
  return h + offl() + thc + r + dev;
}
function pMore() {
  const it = [['rules', 'book', 'House rules', 'Kitchen, guests, the maid'], ['info', 'info', 'House info', 'Contacts, appliances, notes'], ['ex', 'run', 'Exercise', `Your plan, and ${NM(other())}'s if shared`], ['settings', 'set', 'Settings', 'Reminders, colour and this phone']];
  return hero('settings', 'More', 'The rest of the house', '', '', true) + offl() + `<div class="card">${it.map(x => `<button class="morerow" data-a="tab" data-v="${x[0]}"><span class="cic">${ic(x[1], 20)}</span><span style="flex:1">${x[2]}<small>${x[3]}</small></span><span class="chev">${ic('cr', 18)}</span></button>`).join('')}</div>`;
}

/* ================= overlays ================= */
function sheetAdd() {
  const f = S.form, o = other();
  const what = f.editId ? '' : `<div class="segw what"><button class="${f.what === 'entry' ? 'on' : ''}" data-a="fwhat" data-v="entry">To a day</button><button class="${f.what === 'item' ? 'on' : ''}" data-a="fwhat" data-v="item">Shopping</button><button class="${f.what === 'meal' ? 'on' : ''}" data-a="fwhat" data-v="meal">Meal</button></div>`;
  let b = '', foot = '';
  if (f.what === 'entry') {
    b += `<div class="fl">What</div><div class="chips">${Object.entries(KINDS).map(([k, v]) => `<button class="chip ${f.kind === k ? 'on' : ''}" data-a="fkind" data-v="${k}">${ic(v.icon, 16)}${v.name}</button>`).join('')}</div>`;
    b += `<div class="fl">For</div><div class="chips">${['tino', 'jani', 'house'].filter(w => !(w === 'house' && f.kind === 'away')).map(w => `<button class="chip ${f.who === w ? 'on' : ''}" data-a="fwho" data-v="${w}">${av(w, 1)}${NM(w)}${w === me() ? ' (you)' : ''}</button>`).join('')}</div>`;
    b += f.kind === 'away' ? `<div class="two"><div><div class="fl">From</div>${dfield('from')}</div><div><div class="fl">Until</div>${dfield('to')}</div></div>` : `<div class="fl">Day</div>${dfield('from')}`;
    if (f.pick === 'from' || f.pick === 'to') b += miniCal(f.pick);
    b += `<div class="fl">Reason or note</div><input class="inp" id="fNote" data-in="f.note" placeholder="${KPH[f.kind]}" value="${esc(f.note)}">`;
    if (!f.moved) {
      b += `<div class="fl">Repeat</div><div class="chips">${[['none', 'Does not repeat'], ['week', 'Every week'], ['2week', 'Every 2 weeks'], ['month', 'Every month']].map(r => `<button class="chip ${f.repeat === r[0] ? 'on' : ''}" data-a="frep" data-v="${r[0]}">${r[1]}</button>`).join('')}</div>`;
      if (f.repeat === 'week' || f.repeat === '2week') b += `<div class="chips" style="margin-top:8px">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button class="chip sq ${f.days.includes(x) ? 'on' : ''}" data-a="fday" data-v="${x}">${DOW[x]}</button>`).join('')}</div>`;
    }
    b += `<div class="fl">Reminder</div><div class="chips">${Object.entries(REMN).map(([k, v]) => `<button class="chip ${f.remind === k ? 'on' : ''}" data-a="frem" data-v="${k}">${v}</button>`).join('')}</div>`;
    if (f.remind !== 'none') b += `<div class="fl">Send it to</div><div class="chips">${[[me(), 'Me'], [o, NM(o)], ['both', 'Both']].map(r => `<button class="chip ${f.rto === r[0] ? 'on' : ''}" data-a="frto" data-v="${r[0]}">${r[1]}</button>`).join('')}</div>`;
    b += f.moved ? `<div class="help">${ic('rep', 14)}<span>Only this one date moves. The rest of the repeat stays as it is.</span></div>` : `<div class="help">${ic('bell', 14)}<span>Default for ${KHELP[f.kind]}</span></div>`;
    if (f.remind === 'time' && !timeInNote(f.note)) b += `<div class="help">${ic('clock', 14)}<span>No time in the note, so the reminder comes at 07:00.</span></div>`;
    if (f.editId) b += `<button class="mini del" style="margin-top:16px" data-a="entdel">Remove this entry${f.wasRep ? ' (every date)' : ''}</button>`;
    foot = `<button class="pill full" data-a="fsave">${f.moved ? 'Save the moved date' : f.editId ? 'Save changes' : `Save to ${fmt(f.from)}`}</button>`;
  } else if (f.what === 'item') {
    b += `<div class="fl">Item</div><input class="inp" id="fItem" data-in="f.iname" placeholder="For example: Lemons" value="${esc(f.iname)}">${f.err ? `<div class="help err">${f.err}</div>` : ''}`;
    b += `<div class="fl">How many <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></div><input class="inp" data-in="f.iqty" placeholder="For example: 6, or 1 kg" value="${esc(f.iqty)}">`;
    const shops = [...new Set([...SHOPS0, ...shopsUsed('house'), ...shopsUsed('food')])];
    b += `<div class="fl">Shop <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></div><div class="chips">${['', ...shops].map(s => `<button class="chip ${f.ishop === s ? 'on' : ''}" data-a="fshop" data-v="${esc(s)}">${esc(s) || 'Any shop'}</button>`).join('')}</div><input class="inp" style="margin-top:8px" data-in="f.ishop2" placeholder="Another shop" value="${esc(f.ishop2 || '')}">`;
    b += `<div class="fl">List</div><div class="chips"><button class="chip ${f.il === 'house' ? 'on' : ''}" data-a="fil" data-v="house">${ic('home', 16)}Household</button><button class="chip ${f.il === 'food' ? 'on' : ''}" data-a="fil" data-v="food">${ic('meal', 16)}Meals</button></div>`;
    if (f.il === 'food') b += `<div class="fl">For</div><div class="chips">${forChips(f.ifor, 'fifor')}</div><div class="help">General is food that is not for a meal on the plan, like milk or fruit.</div>`;
    foot = `<button class="pill full" data-a="fsave">Add to the list</button>`;
  } else {
    b += `<div class="fl">Day</div>${dfield('mday')}${f.pick === 'mday' ? miniCal('mday') : ''}<div class="fl">Meal</div><div class="chips">${mealsLib().map(m => `<button class="chip ${f.meal === m.id ? 'on' : ''}" data-a="fmeal" data-v="${m.id}">${esc(m.data.name)}</button>`).join('')}<button class="chip" data-a="fnewmeal">${ic('plus', 16)}New meal</button></div>`;
    b += `<div class="help">A meal keeps its ingredients, so you pick it and do not type it again.</div>`;
    foot = `<button class="pill full" data-a="fsave" ${f.meal ? '' : 'disabled'}>Put on the plan</button>${f.meal ? '' : '<div class="mocknote">Pick a meal first.</div>'}`;
  }
  return sheetWrap(f.moved ? 'Move this one date' : f.editId ? 'Change' : 'Add', what + b, foot);
}
function sheetWrap(title, body, foot) {
  return `<div class="ov ${S._fresh.sheet ? 'anim' : ''}" data-a="close"><div class="sheet" data-a="noop"><div class="grab"></div><div class="shead"><div class="ctitle">${title}</div><button class="xbtn" data-a="close" aria-label="Close">${ic('x', 18)}</button></div><div class="sbody" id="SB">${body}</div>${foot ? `<div class="sfoot">${foot}</div>` : ''}</div></div>`;
}
const dfield = k => `<button class="dfield ${S.form.pick === k ? 'open' : ''}" data-a="fpick" data-v="${k}">${ic('cal', 18)}${fmt(S.form[k])}</button>`;
function miniCal(k) {
  const f = S.form, b = D(f[k]), ref = new Date(b.getFullYear(), b.getMonth() + (f.pm || 0), 1), y = ref.getFullYear(), m = ref.getMonth(), t = TODAY();
  const off = (ref.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), n = Math.ceil((off + days) / 7) * 7; let c = '';
  for (let i = 0; i < n; i++) {
    const dd = new Date(y, m, 1 - off + i), d = iso(dd), inM = dd.getMonth() === m, no = k === 'to' && d < f.from;
    const rng = f.kind === 'away' && f.what === 'entry' && f.to && d > f.from && d < f.to;
    c += `<button class="cd ${inM ? '' : 'other'} ${d === t ? 'today' : ''} ${rng ? 'range' : ''} ${d === f[k] ? 'sel' : ''}" ${no ? 'disabled' : `data-a="fset" data-v="${d}"`} aria-label="${fmtL(d)}">${dd.getDate()}</button>`;
  }
  return `<div class="mcal"><div class="mhead"><button class="arrow" data-a="fpm" data-v="-1" aria-label="Earlier month">${ic('cl', 16)}</button><b>${MONL[m]} ${y}</b><button class="arrow" data-a="fpm" data-v="1" aria-label="Later month">${ic('cr', 16)}</button></div>
 <div class="cgrid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<div class="mdow">${x}</div>`).join('')}${c}</div>
 <div class="calfoot"><span>${k === 'from' && f.kind === 'away' ? 'Pick the first day away' : k === 'to' ? 'Pick the last day away' : 'Pick a day'}</span><button class="mini" data-a="fset" data-v="${t}" ${k === 'to' && t < f.from ? 'disabled' : ''}>Today</button></div></div>`;
}
function weekIngr() {
  const wk = weekOf(S.wk), out = [], skipped = [];
  wk.forEach(d => ['supper', ...(S.lunch ? ['lunch'] : [])].forEach(slot => {
    const m = mealOn(d, slot); if (!m) return; if (dinStatus(d).k === 'none' && slot === 'supper') { skipped.push(d); return; }
    (mealDoc(m).data.ing || []).forEach(x => { let o = out.find(o => o.n.toLowerCase() === x.toLowerCase()); if (!o) { o = { n: x, ms: [] }; out.push(o); } o.ms.push({ m, d }); });
  }));
  out.forEach(o => o.has = items().some(i => !i.data.done && i.data.n.toLowerCase() === o.n.toLowerCase()));
  return { out, skipped };
}
function sheetWeek() {
  const { out, skipped } = weekIngr(); const n = out.filter(o => !o.has && S.wsel[o.n] !== false).length;
  return sheetWrap('Add the week to the list', `<div class="sub">Untick what is in the house already.</div>
 ${skipped.map(d => `<div class="dline none" style="margin-top:10px">${ic('meal', 16)}<span>${fmt(d)}: both out, so ${esc(mealName(mealOn(d)))} is left out.</span></div>`).join('')}
 <div style="margin-top:8px">${out.length ? out.map(o => `<button class="ingr ${o.has ? 'has' : ''}" ${o.has ? 'disabled' : `data-a="wtick" data-v="${esc(o.n)}"`}><span class="tick ${!o.has && S.wsel[o.n] !== false ? 'on' : ''}">${ic('check', 16)}</span><span style="flex:1"><span class="iname">${esc(o.n)}</span><div class="im">${o.has ? 'Already on the list' : 'For ' + [...new Set(o.ms.map(x => mealName(x.m)))].map(esc).join(', ')}</div></span></button>`).join('') : '<div class="none">No meals with ingredients are planned this week. Pick them on the meal plan first.</div>'}</div>`,
    `<button class="pill full" data-a="wadd" ${n ? '' : 'disabled'}>Add ${n} ${n === 1 ? 'item' : 'items'} to the list</button>${n ? '' : '<div class="mocknote">Everything is on the list already, or unticked.</div>'}`);
}
function sheetMeal() {
  const d = S.mpick, cur = mealOn(d), curL = mealOn(d, 'lunch');
  if (S.nm) {
    const n = S.nm;
    const body = `<div class="sub">${n.orig ? 'Change the name or what goes in it. Days that already have this meal keep it.' : `For ${fmtL(d)}. Saved meals stay in the list, so next time you only pick them.`}</div>
  <div class="fl">Name of the meal</div><input class="inp" id="nmName" data-in="nm.name" placeholder="For example: Jani's lasagne" value="${esc(n.name)}" autocomplete="off">
  <div class="fl">What goes in it</div><div class="addrow"><input class="inp" id="nmIng" data-in="nm.t" placeholder="One ingredient, then Add" value="${esc(n.t)}" autocomplete="off" enterkeyhint="done"><button class="pill" data-a="nmadd">Add</button></div>
  <div class="chips" style="margin-top:10px">${n.ing.length ? n.ing.map((x, i) => `<span class="chip on">${esc(x)}<button data-a="nmdel" data-v="${i}" aria-label="Remove ${esc(x)}" title="Remove">${ic('x', 14)}</button></span>`).join('') : '<span class="none">Nothing yet. A meal may have no ingredients, like Eating out.</span>'}</div>
  ${n.err ? `<div class="help err">${n.err}</div>` : ''}<div class="help">These go on the Meals list, under this meal, when you add the week.</div>
  ${n.orig ? '<button class="mini del" style="margin-top:14px" data-a="nmremove">Remove this meal from the list of meals</button>' : ''}`;
    return sheetWrap(n.orig ? 'Change ' + esc(n.name || '') : 'New meal', body, `<button class="pill full" data-a="nmsave">${n.orig ? 'Save meal' : 'Save meal and plan it for ' + fmt(d)}</button>`);
  }
  const onList = cur ? items().filter(i => !i.data.done && (i.data.for || []).some(x => x.d === d && x.m === cur)).map(i => i.data.n) : [];
  const chips = (slot, c) => `<div class="chips">${mealsLib().map(m => `<button class="chip ${c === m.id ? 'on' : ''}" data-a="setmeal" data-v="${m.id}" data-w="${slot}">${esc(m.data.name)}</button>`).join('')}<button class="chip ${!c ? 'on' : ''}" data-a="setmeal" data-v="" data-w="${slot}">Nothing planned</button>${slot === 'supper' ? `<button class="chip" data-a="nmnew">${ic('plus', 16)}New meal</button>` : ''}</div>`;
  return sheetWrap(fmtL(d), `${dline(d, null)}
 <div class="fl">Supper</div>${chips('supper', cur)}
 ${S.lunch ? `<div class="fl">Lunch</div>${chips('lunch', curL)}` : ''}
 ${cur ? `<div class="fl">What goes in it</div><div class="sub">${(mealDoc(cur).data.ing || []).length ? mealDoc(cur).data.ing.map(esc).join(', ') : 'Nothing to buy.'}</div><button class="mini" style="margin-top:8px" data-a="nmedit">Change this meal</button>
 <div class="fl">On the shopping list for this day</div><div class="sub">${onList.length ? onList.map(esc).join(', ') : 'Nothing yet. Use Add the week to the list on the meal plan.'}</div>` : ''}<div class="help">Tap a meal to put it on this day, or make your own with New meal.</div>`, '');
}
/* edit sheets for contacts, appliances, notes and exercise sessions */
function sheetEdit() {
  const e = S.ed, k = e.kind; let b = '', title = '';
  const inp = (key, label, ph, type) => `<div class="fl">${label}</div><input class="inp" ${type ? `type="${type}"` : ''} data-in="ed.${key}" placeholder="${ph || ''}" value="${esc(e[key] || '')}">`;
  if (k === 'contact') { title = e.id ? 'Change contact' : 'Add a contact'; b = inp('name', 'Who', 'For example: Plumber, Sipho') + inp('what', 'What they do, when', 'For example: Comes when called') + inp('phone', 'Phone number', '', 'tel') + `<div class="help">${ic('lock', 14)}<span>${SAFE.split('. ')[0]}.</span></div>`; }
  if (k === 'appliance') { title = e.id ? 'Change appliance' : 'Add an appliance'; b = inp('name', 'What', 'For example: Fridge') + `<div class="two"><div>${inp('bought', 'Bought', '', 'month')}</div><div>${inp('until', 'Warranty until', '', 'date')}</div></div><div class="srow" style="margin-top:10px"><div class="stxt">Remind us a month before<small>To both of you, if Warranties is on in Settings.</small></div>${sw(e.remind, 'edsw', 'remind')}</div>`; }
  if (k === 'note') { title = e.id ? 'Change note' : 'Add a note'; b = `<div class="warn" style="margin-top:6px">${ic('lock', 18)}<span><b>${SAFE.split('. ')[0]}.</b> ${SAFE.split('. ')[1]}</span></div>` + inp('title', 'Title', 'For example: Where the stopcock is') + `<div class="fl">Note</div><textarea class="inp" data-in="ed.text" placeholder="Write it here">${esc(e.text || '')}</textarea>`; }
  if (k === 'exsession') { title = e.id ? 'Change session' : 'Add a session'; b = inp('t', 'What', 'For example: Run 5 km') + `<div class="fl">${e.id ? 'Day' : 'Days'}</div><div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button class="chip sq ${e.days.includes(x) ? 'on' : ''}" data-a="edday" data-v="${x}">${DOW[x]}</button>`).join('')}</div>` + inp('at', 'Time', '', 'time') + `<div class="srow" style="margin-top:10px"><div class="stxt">Reminder at the time<small>Only to you.</small></div>${sw(e.remind, 'edsw', 'remind')}</div>`; }
  if (e.err) b += `<div class="help err">${e.err}</div>`;
  if (e.id) b += `<button class="mini del" style="margin-top:16px" data-a="eddel">Remove</button>`;
  return sheetWrap(title, b, `<button class="pill full" data-a="edsave">Save</button>`);
}

/* sign-in and the first time */
function signIn() {
  const a = S.auth, desk = S.view === 'desk', ios = store.isIOS(), stand = store.isStandalone();
  const h = hero('home', 'Welcome to', '<span class="biglogo">BETHAL</span>', 'Our house, on both phones.', '');
  const iosFirst = ios && !stand ? `<div class="warn">${ic('info', 18)}<span><b>On an iPhone, start from the home screen.</b> In Safari tap ${ic('share', 15)} Share, then Add to Home Screen, then Add. Open BETHAL from the new icon and sign in there.</span></div>` : '';
  let body, foot;
  if (a.step === 'sent') {
    const top = a.have
      ? `<div class="ctitle" style="margin-bottom:6px">Paste your sign-in link</div><div class="sub">Press and hold the link you were sent, tap <b>Copy</b>, and paste it here. A link works once, for 1 hour.</div>`
      : `<div class="ctitle" style="margin-bottom:6px">Check your email</div><div class="sub">We sent a sign-in link to <b>${esc(a.email)}</b>.</div>
    <div class="sub" style="margin-top:10px"><b>${desk ? 'On this computer' : ios ? 'On this iPhone' : 'On this phone'}:</b> ${ios ? 'the link opens Safari, not BETHAL. So press and hold the link in the email, tap Copy Link, and paste it here.' : 'tap the link in the email. Or copy the link and paste it here.'}</div>`;
    body = `<div class="card">${top}
    <textarea class="inp" style="margin-top:10px;height:70px" data-in="auth.link" placeholder="Paste the link here">${esc(a.link)}</textarea>
    ${a.err ? `<div class="help err">${esc(a.err)}</div>` : ''}
    <button class="mini" style="margin-top:12px" data-a="signback">${a.have ? 'Back' : 'Use another email address'}</button></div>`;
    foot = `<button class="pill full" data-a="uselink" ${a.busy ? 'disabled' : ''}>${a.busy ? 'Signing in…' : 'Sign in with this link'}</button>`;
  } else {
    body = `${iosFirst}<div class="card"><div class="fl" style="margin-top:2px">Your email address</div><input class="inp" type="email" inputmode="email" autocomplete="email" data-in="auth.email" placeholder="name@example.com" value="${esc(a.email)}"><div class="help">${ic('lock', 14)}<span>Only Tino and Jani can get in. Nobody else can sign up.</span></div>${a.err ? `<div class="help err">${esc(a.err)}</div>` : ''}<button class="mini" style="margin-top:12px" data-a="havelink">I have a sign-in link already</button></div>`;
    foot = `<button class="pill full" data-a="signsend" ${a.busy ? 'disabled' : ''}>${a.busy ? 'Sending…' : 'Send me a sign-in link'}</button>`;
  }
  return `<div class="onb"><div class="obody" id="OB">${h}${body}</div><div class="ofoot">${foot}</div></div>`;
}
function whoScreen() {
  const P = store.st.people || {}, a = S.auth;
  const h = hero('home', 'One more step', 'Who are you?', 'BETHAL remembers it for this login.', '');
  const btn = w => `<button class="pill full ${P[w] ? 'ghost' : ''}" style="margin-top:10px" data-a="claim" data-v="${w}" ${P[w] ? 'disabled' : ''}>${av(w)} ${NM(w)}${P[w] ? ' · taken' : ''}</button>`;
  return `<div class="onb"><div class="obody" id="OB">${h}<div class="card">${btn('tino')}${btn('jani')}${a.err ? `<div class="help err">${esc(a.err)}</div>` : ''}</div></div><div class="ofoot"><button class="mini" data-a="signout">Sign out</button></div></div>`;
}
function firstTime() {
  const m = me(), ios = store.isIOS(), desk = S.view === 'desk', s = prof(), fromSet = S.onbFrom === 'settings', stand = store.isStandalone(), on2 = S.push === 'on';
  const step = (n, state, t, sub, extra) => `<div class="ostep ${state}"><span class="stepn">${state === 'done' ? ic('check', 15) : n}</span><div style="flex:1;min-width:0"><div class="otitle">${t}</div><div class="sub">${sub}</div>${extra || ''}</div></div>`;
  const rem = `<div class="srow"><div class="stxt">Tomorrow, each evening<small>At ${esc(s.eveAt)}</small></div>${sw(s.eve, 'set', 'eve')}</div><div class="srow"><div class="stxt">Dinner tonight?<small>At ${esc(s.dqAt)}, if you have not answered</small></div>${sw(s.dq, 'set', 'dq')}</div>`;
  let steps;
  if (desk) {
    steps = step(1, on2 ? 'done' : '', 'Reminders on this computer (optional)', 'Your phone gets them. Allow them here too only if you want them while you work.', on2 ? `<div class="okline">${ic('check', 15)} Allowed in this browser</div>` : `<button class="pill small ghost" data-a="pushon">Allow in this browser</button>`)
      + step(2, '', 'Your reminders', 'You can change these later in Settings.', rem);
  } else {
    const how = ios ? `In Safari, tap ${ic('share', 15)} <b>Share</b>, then <b>Add to Home Screen</b>, then <b>Add</b>. Then open BETHAL from the new icon.` : `In Chrome, tap <b>⋮</b> at the top right, then <b>Add to home screen</b> (or <b>Install app</b>), then <b>Install</b>. Then open BETHAL from the new icon.`;
    const nWait = ios && !stand;
    steps = step(1, stand ? 'done' : '', 'Put BETHAL on your home screen', how, stand ? `<div class="okline">${ic('check', 15)} Opened from the home screen</div>` : '')
      + step(2, on2 ? 'done' : nWait ? 'wait' : '', 'Allow reminders', nWait ? 'Do step 1 first. An iPhone only allows reminders for an app opened from the home screen (iOS 16.4 or newer).' : 'Tap Allow, then Allow again when the phone asks.', on2 ? `<div class="okline">${ic('check', 15)} Reminders reach this phone</div><button class="mini" style="margin-top:8px" data-a="pushtest">Send a test reminder</button>` : nWait ? '' : `<button class="pill small" data-a="pushon">Allow reminders</button>`)
      + step(3, '', 'Your reminders', 'You can change these later in Settings.', rem);
  }
  const h = hero('home', desk ? 'First time on this computer' : `First time on this ${ios ? 'iPhone' : 'phone'}`, `Welcome, ${NM(m)}`, desk ? 'One short step, once.' : 'Three short steps, once.', '', true);
  const ready = desk || on2;
  const foot = fromSet ? `<button class="pill full" data-a="onbdone">Back to Settings</button>` : `<button class="pill full ${ready ? '' : 'ghost'}" data-a="onbdone">${ready ? 'Open BETHAL' : 'Open BETHAL without reminders for now'}</button>`;
  return `<div class="onb"><div class="obody" id="OB">${h}${steps}</div><div class="ofoot">${foot}</div></div>`;
}

/* ================= shell ================= */
const TABS = [['home', 'home', 'Home'], ['schedule', 'cal', 'Schedule'], ['shop', 'cart', 'Shopping'], ['meals', 'meal', 'Meals'], ['more', 'more', 'More']];
const NAV = [['home', 'home', 'Home'], ['schedule', 'cal', 'Schedule'], ['shop', 'cart', 'Shopping list'], ['meals', 'meal', 'Meal plan'], ['rules', 'book', 'House rules'], ['info', 'info', 'House info'], ['ex', 'run', 'Exercise'], ['settings', 'set', 'Settings']];
function page() { return ({ home: pHome, schedule: pSched, shop: pShop, meals: pMeals, rules: pRules, info: pInfo, ex: pEx, settings: pSettings, more: pMore }[S.tab] || pHome)(); }
function overlays() {
  let h = '';
  if (S.dayOpen && S.view === 'phone' && S.tab === 'schedule') h += dayPage();
  if (S.sheet === 'add' && S.form) h += sheetAdd(); else if (S.sheet === 'week') h += sheetWeek(); else if (S.sheet === 'meal') h += sheetMeal(); else if (S.sheet === 'rulespage') h += pageRules(); else if (S.sheet === 'edit' && S.ed) h += sheetEdit();
  if (S.onb) h += firstTime();
  if (S.toast) h += `<div class="toast" role="status">${esc(S.toast)}</div>`;
  return h;
}
const root = () => document.getElementById('app');
function render() {
  S.view = view();
  const R = root(), st = store.st;
  const vibe = (st.me && prof().vibe) || store.local.get('vibe', 'peach');
  setTheme(() => vibe); document.documentElement.className = 'th-' + vibe;
  const mEl = R.querySelector('#M'), y = mEl ? mEl.scrollTop : 0, key = S.tab + S.view + (st.me || ''), same = render.last === key; render.last = key;
  const pv = render.prev || {}, cur = { sheet: S.sheet, day: S.dayOpen && S.view === 'phone', sel: S.sel, onb: !!S.onb, auth: S.auth.step }; render.prev = cur;
  S._fresh = { sheet: !!cur.sheet && cur.sheet !== pv.sheet, day: cur.day && !pv.day };
  const keepY = id => { const e = R.querySelector('#' + id); return e ? e.scrollTop : 0; };
  const sbY = keepY('SB'), dbY = keepY('DB'), obY = keepY('OB');
  R.className = 'app ' + (S.view === 'desk' ? 'desk' : 'ph');
  if (!st.ready) { R.innerHTML = '<div class="loading">BETHAL</div>'; return; }
  if (!st.session) { R.innerHTML = signIn(); }
  else if (!st.me) { R.innerHTML = whoScreen(); }
  else if (S.view === 'phone') {
    const tabOn = t => S.tab === t || (t === 'more' && ['rules', 'info', 'ex', 'settings', 'more'].includes(S.tab));
    R.innerHTML = `<div class="main" id="M">${page()}</div><nav class="tabs">${TABS.map(t => `<button class="tab ${tabOn(t[0]) ? 'on' : ''}" data-a="tab" data-v="${t[0]}">${ic(t[1], 24)}${t[2]}</button>`).join('')}</nav>
  <button class="fab" data-a="add" aria-label="Add" title="Add a day, an item or a meal">${ic('plus', 28)}</button>` + overlays();
  } else {
    if (S.tab === 'more') S.tab = 'rules';
    R.innerHTML = `<aside class="side"><div class="logo">BETHAL</div><div class="logosub">Tino and Jani's house</div>
  ${NAV.map(t => `<button class="nav ${S.tab === t[0] ? 'on' : ''}" data-a="tab" data-v="${t[0]}">${ic(t[1], 20)}${t[2]}</button>`).join('')}
  <button class="pill addbtn" data-a="add">${ic('plus', 18)} Add</button>
  <div class="me">${av(me())}<span>Signed in as <b>${NM(me())}</b></span></div></aside>
  <div class="main" id="M">${page()}</div>` + overlays();
  }
  const nm = R.querySelector('#M'); if (nm && same) nm.scrollTop = y;
  const setY = (id, v, ok) => { if (!ok) return; const e = R.querySelector('#' + id); if (e) e.scrollTop = v; };
  setY('SB', sbY, !S._fresh.sheet); setY('DB', dbY, !S._fresh.day && cur.sel === pv.sel); setY('OB', obY, cur.onb === pv.onb && cur.auth === pv.auth);
  if (S.focus) { const el = R.querySelector('#' + S.focus); if (el) { el.focus(); const v = el.value; el.value = ''; el.value = v; } S.focus = null; }
}
window.addEventListener('resize', () => { if (view() !== S.view) render(); });

let tt; function toast(m) { S.toast = m; clearTimeout(tt); tt = setTimeout(() => { S.toast = null; document.querySelectorAll('.toast').forEach(t => t.remove()); }, 3600); }
function newForm(what, d) { return { what: what || 'entry', kind: 'appt', who: me(), from: d || S.sel || TODAY(), to: null, note: '', repeat: 'none', days: [], remind: 'time', rto: me(), iname: '', iqty: '', ishop: '', ishop2: '', il: S.shopView, ifor: S.shopView === 'food' ? S.shopFor : '', mday: d || TODAY(), meal: null }; }
function applyKind(f, k) {
  f.kind = k; const d = KDEF[k]; f.remind = d.remind; f.rto = d.to === 'both' ? 'both' : me();
  if (d.who) f.who = d.who; else if (f.who === 'house') f.who = me();
  if (k === 'maid') { f.repeat = 'week'; f.days = [2, 5]; } else if (f.repeat === 'week' && f.days.join() === '2,5') { f.repeat = 'none'; f.days = []; }
  f.to = k === 'away' ? add(f.from, 2) : null;
}
function addItem(name, qty, shop, l, fr, quiet) {
  name = name.trim(); if (!name) return false; l = l || 'food'; fr = fr || [];
  const ex = items().find(i => !i.data.done && i.data.n.toLowerCase() === name.toLowerCase());
  if (ex) {
    const ef = ex.data.for || [], nw = fr.filter(x => !ef.some(y => y.m === x.m && y.d === x.d));
    if (nw.length && ex.data.l === 'food') { store.put({ id: ex.id, kind: 'item', data: Object.assign({}, ex.data, { for: [...ef, ...nw].sort((a, b) => a.d < b.d ? -1 : 1) }) }); if (!quiet) toast(`${ex.data.n} was on the list already. Now it is also for ${mealName(nw[0].m)}.`); }
    else if (!quiet) toast(`${ex.data.n} is already on the list.`);
    return false;
  }
  store.put({ kind: 'item', data: { n: cap(name), q: qty || '', g: guess(name), s: shop || '', l, for: fr.slice(), done: false } });
  return true;
}
const whereTxt = (l, fr) => l === 'house' ? 'the Household list' : fr && fr.length ? `the Meals list, for ${mealName(fr[0].m)}` : 'the Meals list, under General';
const setDinner = (d, w, v) => store.put({ id: 'dinner:' + d + ':' + w, kind: 'dinner', data: { d, w, v } });
async function refreshPush() { S.push = await store.pushState(); render(); }
function setShared(sh) {
  const m = me();
  store.put({ id: 'explan:' + m, kind: 'explan', owner: m, private: false, data: { shared: sh } });   // always shared, so the other phone hears 'private now' and hides the plan
  store.all().filter(d => (d.kind === 'exsession' || d.kind === 'exdone') && d.owner === m).forEach(d => store.put({ id: d.id, kind: d.kind, owner: m, private: !sh, data: d.data, deleted: d.deleted }));
}

/* ================= actions ================= */
const A = {
  noop() { },
  tab(x) { S.tab = x.v; S.sheet = null; S.dayOpen = false; S.editRule = null; S.newHead = null; },
  go(x) { S.tab = x.v; S.sel = x.d; S.smode = 'month'; S.mon = monOf(x.d); S.dayOpen = S.view === 'phone'; },
  dayback() { S.dayOpen = false; },
  daystep(x) { S.sel = add(S.sel, +x.v); S.mon = monOf(S.sel); },
  fpick(x) { const f = S.form; f.pick = f.pick === x.v ? null : x.v; f.pm = 0; },
  fset(x) {
    const f = S.form, k = f.pick; f[k] = x.v; f.pm = 0;
    if (k === 'from' && f.kind === 'away' && f.what === 'entry') { if (!f.to || f.to < f.from) f.to = f.from; f.pick = 'to'; } else f.pick = null;
  },
  fpm(x) { S.form.pm = (S.form.pm || 0) + (+x.v); },
  close() { S.sheet = null; S.form = null; S.nm = null; S.ed = null; },
  add(x) { S.form = newForm(S.tab === 'shop' ? 'item' : S.tab === 'meals' ? 'meal' : 'entry', x.d || (S.tab === 'schedule' ? S.sel : TODAY())); S.sheet = 'add'; },
  fwhat(x) { S.form.what = x.v; },
  fkind(x) { applyKind(S.form, x.v); },
  fwho(x) { S.form.who = x.v; },
  frep(x) { S.form.repeat = x.v; if ((x.v === 'week' || x.v === '2week') && !S.form.days.length) S.form.days = [dow(S.form.from)]; },
  fday(x) { const n = +x.v, d = S.form.days; S.form.days = d.includes(n) ? d.filter(z => z !== n) : [...d, n]; },
  frem(x) { S.form.remind = x.v; }, frto(x) { S.form.rto = x.v; }, fshop(x) { S.form.ishop = x.v; S.form.ishop2 = ''; }, fmeal(x) { S.form.meal = x.v; },
  fsave() {
    const f = S.form, o = other();
    if (f.what === 'item') {
      if (!f.iname.trim()) { f.err = 'Type the item first.'; return; } f.err = '';
      const fr = f.il === 'food' ? forOf(f.ifor) : [], shop = (f.ishop2 || '').trim() || f.ishop;
      if (addItem(f.iname, f.iqty, shop, f.il, fr)) { S.sheet = null; S.shopView = f.il; toast(`${f.iname.trim()} is on ${whereTxt(f.il, fr)}.`); } return;
    }
    if (f.what === 'meal') { if (!f.meal) return; store.put({ id: 'plan:' + f.mday + ':supper', kind: 'plan', data: { d: f.mday, slot: 'supper', meal: f.meal } }); S.sheet = null; toast(`${mealName(f.meal)} is planned for ${fmt(f.mday)}.`); return; }
    const old = f.editId ? store.get(f.editId) : null;
    const data = { kind: f.kind, who: f.who, from: f.from, to: f.kind === 'away' ? f.to : null, note: f.note.trim() || KINDS[f.kind].name, rep: f.moved ? 'none' : f.repeat, days: f.repeat === 'week' || f.repeat === '2week' ? (f.days.length ? f.days : [dow(f.from)]) : [], skip: old ? (old.data.skip || []) : [], remind: f.remind, rto: f.remind === 'none' ? (f.rto || me()) : f.rto };
    if (f.moveFrom) { const od = store.get(f.moveFrom.id); if (od) store.put({ id: od.id, kind: 'entry', data: Object.assign({}, od.data, { skip: [...(od.data.skip || []), f.moveFrom.d] }) }); }
    store.put({ id: f.editId || undefined, kind: 'entry', data });
    S.sel = f.from; S.sheet = null;
    const r = f.remind === 'none' ? 'No reminder.' : (f.rto === 'both' ? 'You both get' : f.rto === me() ? 'You get' : NM(o) + ' gets') + ' a reminder ' + ({ time: 'at ' + (timeInNote(f.note) || '07:00'), morning: 'in the morning of the day', evening: 'the evening before' }[f.remind]) + '.';
    toast(`${f.editId ? 'Changed' : 'Saved'} on ${fmt(f.from)}. ${r}`);
  },
  entedit(x) {
    const d = store.get(x.id); if (!d) return; const e = d.data;
    S.form = Object.assign(newForm('entry', e.from), { editId: d.id, kind: e.kind, who: e.who, from: e.from, to: e.to, note: e.note, repeat: e.rep || 'none', days: (e.days || []).slice(), remind: e.remind, rto: e.rto, wasRep: (e.rep || 'none') !== 'none' }); S.sheet = 'add';
  },
  entdel() { const f = S.form; store.remove(f.editId); S.sheet = null; S.form = null; toast('Removed.'); },
  sel(x) { S.sel = x.d; if (S.view === 'phone') S.dayOpen = true; },
  mon(x) { S.mon += +x.v; }, smode(x) { S.smode = x.v; },
  din(x) {
    const cur = din(x.d, x.w), nv = cur.v === x.v && !cur.rep ? null : x.v;
    setDinner(x.d, x.w, nv);
    const st = dinStatus(x.d);
    if (x.d === TODAY() && nv) { store.notify({ type: 'dinner', d: x.d, v: nv }).catch(() => { }); toast(`${NM(other())} gets a message${store.st.online ? '' : ' when there is signal'}: "${NM(x.w)}: ${nv === 'in' ? 'In' : 'Out'} for dinner tonight".${st.k === 'together' ? ' Dinner together.' : ''}`); }
    else toast(nv ? `Saved: ${nv === 'in' ? 'In' : 'Out'} on ${fmt(x.d)}.` : 'Answer taken back.');
  },
  dinrep(x) { store.put({ kind: 'dinrep', data: { w: me(), dow: dow(x.d), v: x.v } }); toast(`${x.v === 'in' ? 'In' : 'Out'} for dinner every ${DOWL[dow(x.d)]}. A single day can still be changed.`); },
  dinrepdel(x) { store.remove(x.id); toast('Not repeating any more.'); },
  skip(x) { const d = store.get(x.id); const e = Object.assign({}, d.data); e.skip = [...(e.skip || []), x.d]; store.put({ id: d.id, kind: 'entry', data: e }); toast(`${KINDS[e.kind].name} skipped on ${fmt(x.d)} only. The rest of the repeat stays.`); },
  unskip(x) { const d = store.get(x.id); const e = Object.assign({}, d.data); e.skip = (e.skip || []).filter(s => s !== x.d); store.put({ id: d.id, kind: 'entry', data: e }); },
  moveone(x) {
    const d = store.get(x.id), e = d.data;
    const f = newForm('entry', add(x.d, 1)); Object.assign(f, { kind: e.kind, who: e.who, note: e.note, remind: e.remind, rto: e.rto, moved: true, moveFrom: { id: d.id, d: x.d } }); S.form = f; S.sheet = 'add';
  },
  tick(x) { const d = store.get(x.id); store.put({ id: d.id, kind: 'item', data: Object.assign({}, d.data, { done: !d.data.done }) }); },
  clear() { const ds = items().filter(i => i.data.done && i.data.l === S.shopView); ds.forEach(d => store.remove(d.id)); toast(`${ds.length} ticked ${ds.length === 1 ? 'item' : 'items'} cleared.`); },
  shopf(x) { S.shopFilter = x.v; },
  sug(x) { const fr = S.shopView === 'food' ? forOf(S.shopFor) : []; if (addItem(x.v, '', S.shopFilter === 'All' ? '' : S.shopFilter, S.shopView, fr)) toast(`${x.v} is on ${whereTxt(S.shopView, fr)}.`); S.shopText = ''; S.focus = 'shopIn'; },
  shopadd() {
    const m = S.shopText.trim().match(/^(.*?)(?:\s+(\d[\d.,]*\s*[a-z]*))?$/i); if (!m || !m[1]) return; const fr = S.shopView === 'food' ? forOf(S.shopFor) : [];
    if (addItem(m[1], m[2] || '', S.shopFilter === 'All' ? '' : S.shopFilter, S.shopView, fr)) toast(`${cap(m[1])} is on ${whereTxt(S.shopView, fr)}.`); S.shopText = ''; S.focus = 'shopIn';
  },
  theme(x) { setProf('vibe', x.v); store.local.set('vibe', x.v); },
  shopv(x) { S.shopView = x.v; S.shopFilter = 'All'; },
  shopfor(x) { S.shopFor = x.v; },
  shopmeals() { S.tab = 'shop'; S.shopView = 'food'; },
  fil(x) { S.form.il = x.v; }, fifor(x) { S.form.ifor = x.v; },
  fnewmeal() { S.mpick = S.form.mday; S.form = null; S.nm = { name: '', ing: [], t: '', orig: null }; S.sheet = 'meal'; S.focus = 'nmName'; },
  nmnew() { S.nm = { name: '', ing: [], t: '', orig: null }; S.focus = 'nmName'; },
  nmedit() { const m = mealDoc(mealOn(S.mpick)); S.nm = { name: m.data.name, ing: (m.data.ing || []).slice(), t: '', orig: m.id }; },
  nmadd() { const n = S.nm, t = n.t.trim(); if (t && !n.ing.some(x => x.toLowerCase() === t.toLowerCase())) n.ing.push(cap(t)); n.t = ''; S.focus = 'nmIng'; },
  nmdel(x) { S.nm.ing.splice(+x.v, 1); },
  nmremove() { const n = S.nm; store.remove(n.orig); S.nm = null; S.sheet = null; toast('The meal is removed from the list of meals. Days that had it keep their plan empty.'); },
  nmsave() {
    const n = S.nm, name = n.name.trim(), d = S.mpick;
    if (!name) { n.err = 'Give the meal a name.'; S.focus = 'nmName'; return; }
    if (mealsLib().some(m => m.data.name.toLowerCase() === name.toLowerCase() && m.id !== n.orig)) { n.err = 'There is a meal with that name already. Pick it, or use another name.'; return; }
    if (n.t.trim()) A.nmadd();
    const doc = store.put({ id: n.orig || undefined, kind: 'meal', data: { name: cap(name), ing: n.ing.slice() } });
    if (!n.orig) store.put({ id: 'plan:' + d + ':supper', kind: 'plan', data: { d, slot: 'supper', meal: doc.id } });
    S.nm = null; S.sheet = null; S.focus = null;
    toast(n.orig ? `${name} is saved.` : `${name} is saved and planned for ${fmt(d)}. Next time you only pick it.`);
  },
  week() { S.wsel = {}; S.sheet = 'week'; },
  wtick(x) { S.wsel[x.v] = S.wsel[x.v] === false; },
  wadd() { const { out } = weekIngr(); let n = 0; out.forEach(o => { if (!o.has && S.wsel[o.n] !== false) { if (addItem(o.n, '', '', 'food', o.ms, true)) n++; } }); S.sheet = null; S.shopView = 'food'; toast(`${n} ${n === 1 ? 'item' : 'items'} added to the Meals list, each under its meal.`); },
  wk(x) { S.wk = Math.max(-4, Math.min(8, S.wk + (+x.v))); },
  mealpick(x) { S.mpick = x.d; S.nm = null; S.sheet = 'meal'; },
  setmeal(x) { const slot = x.w || 'supper'; store.put({ id: 'plan:' + S.mpick + ':' + slot, kind: 'plan', data: { d: S.mpick, slot, meal: x.v || null } }); S.sheet = null; toast(x.v ? `${mealName(x.v)} on ${fmt(S.mpick)}.` : `Nothing planned on ${fmt(S.mpick)}.`); },
  lunch() { S.lunch = !S.lunch; store.local.set('lunch', S.lunch); },
  ruleedit(x) { S.editRule = x.v; S.ruleText = store.get(x.v).data.t; S.focus = 'ruleIn'; },
  ruleadd(x) { S.editRule = 'new:' + x.v; S.ruleText = ''; S.focus = 'ruleIn'; },
  rulecancel() { S.editRule = null; },
  ruledel() { store.remove(S.editRule); S.editRule = null; toast('Rule removed.'); },
  rulesave() {
    const t = S.ruleText.trim(); if (!t) { S.editRule = null; return; }
    if (S.editRule.startsWith('new:')) { const g = S.editRule.slice(4); store.put({ kind: 'rule', data: { g, t, sort: rulesOf(g).length + 1 } }); }
    else { const r = store.get(S.editRule); store.put({ id: r.id, kind: 'rule', data: Object.assign({}, r.data, { t }) }); }
    S.editRule = null; toast('Rule saved. It shows that you changed it today.');
  },
  headnew() { S.newHead = ''; S.focus = 'headIn'; }, headcancel() { S.newHead = null; },
  headsave() { const h = (S.newHead || '').trim(); if (h) store.put({ kind: 'rulegroup', data: { h: cap(h), sort: groupsR().length + 1 } }); S.newHead = null; },
  rulespage() { S.sheet = 'rulespage'; },
  async rulesshare() { const text = rulesText(); try { if (navigator.share) await navigator.share({ title: 'House rules', text }); else { await navigator.clipboard.writeText(text); toast('The rules are copied. Paste them in WhatsApp or an email.'); render(); } } catch (e) { } },
  print() { window.print(); },
  info(x) { S.info = x.v; },
  exwho(x) { S.exwho = x.v; },
  extick(x) { const d = store.get(x.id), id = 'exdone:' + x.id + ':' + x.d, done = !exDone(x.id, x.d); store.put({ id, kind: 'exdone', owner: me(), private: d.private, data: { s: x.id, d: x.d, done } }); if (done) toast(exShared(me()) ? `Done. ${NM(other())} sees your tick.` : 'Done.'); },
  exshare() { const sh = !exShared(me()); setShared(sh); toast(sh ? `Shared. ${NM(other())} now sees your plan.` : 'Private. Only you see your plan now.'); },
  async cheer() { try { await store.notify({ type: 'cheer' }); toast(`${NM(other())} gets a cheer from you.`); } catch { toast('No signal. Try again later.'); } render(); },
  set(x) { setProf(x.v, !prof()[x.v]); },
  edit(x) {
    const d = x.id ? store.get(x.id) : null, k = x.v;
    S.ed = Object.assign({ kind: k, id: d ? d.id : null }, k === 'exsession' ? { t: '', at: '06:00', remind: true, days: [dow(TODAY())] } : k === 'appliance' ? { remind: true } : {}, d ? d.data : {});
    if (k === 'exsession' && d) S.ed.days = [d.data.dow];
    S.sheet = 'edit';
  },
  edday(x) { const n = +x.v, e = S.ed; e.days = e.id ? [n] : e.days.includes(n) ? e.days.filter(z => z !== n) : [...e.days, n]; },
  edsw(x) { S.ed[x.v] = !S.ed[x.v]; },
  eddel() { store.remove(S.ed.id); S.sheet = null; S.ed = null; toast('Removed.'); },
  edsave() {
    const e = S.ed, k = e.kind, need = { contact: 'name', appliance: 'name', note: 'title', exsession: 't' }[k];
    if (!(e[need] || '').trim()) { e.err = 'Fill in the first field.'; return; }
    if (k === 'contact') store.put({ id: e.id || undefined, kind: k, data: { name: e.name.trim(), what: (e.what || '').trim(), phone: (e.phone || '').trim(), icon: cIcon(e.name + ' ' + (e.what || '')) } });
    if (k === 'appliance') store.put({ id: e.id || undefined, kind: k, data: { name: e.name.trim(), bought: e.bought || '', until: e.until || '', remind: !!e.remind } });
    if (k === 'note') store.put({ id: e.id || undefined, kind: k, data: { title: e.title.trim(), text: (e.text || '').trim() } });
    if (k === 'exsession') {
      if (!e.days.length) { e.err = 'Pick a day.'; return; }
      const priv = !exShared(me());
      if (!exPlan(me())) store.put({ id: 'explan:' + me(), kind: 'explan', owner: me(), private: false, data: { shared: !priv } });
      if (e.id) store.put({ id: e.id, kind: k, owner: me(), private: priv, data: { dow: e.days[0], t: e.t.trim(), at: e.at || '', remind: !!e.remind } });
      else e.days.forEach(dd => store.put({ kind: k, owner: me(), private: priv, data: { dow: dd, t: e.t.trim(), at: e.at || '', remind: !!e.remind } }));
    }
    S.sheet = null; S.ed = null; toast('Saved.');
  },
  sessedit(x) { A.edit({ v: 'exsession', id: x.id }); },
  /* sign-in */
  async signsend() {
    const a = S.auth, em = a.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) { a.err = 'Type your email address.'; return; }
    a.busy = true; a.err = ''; render();
    try { await store.sendLink(em); a.step = 'sent'; } catch (e) { a.err = /signups not allowed|not found|Signups/i.test(e.message) ? 'This email address has no BETHAL login. Use the address Tino invited.' : /rate|seconds/i.test(e.message) ? 'Too many emails. Wait a minute and try again.' : e.message; }
    a.busy = false; render();
  },
  signback() { S.auth.step = 'email'; S.auth.err = ''; S.auth.link = ''; S.auth.have = false; },
  havelink() { S.auth.step = 'sent'; S.auth.err = ''; S.auth.link = ''; S.auth.have = true; },
  async uselink() { const a = S.auth; a.busy = true; a.err = ''; render(); try { await store.useLink(a.link); } catch (e) { a.err = e.message; } a.busy = false; render(); },
  async claim(x) { const a = S.auth; a.err = ''; try { await store.claim(x.v); startOnb(); } catch (e) { a.err = e.message; } render(); },
  async signout() { await store.signOut(); },
  /* reminders */
  async pushon() { try { S.push = await store.subscribePush(); toast('Reminders reach this ' + (S.view === 'desk' ? 'browser' : 'phone') + ' now.'); } catch (e) { toast(e.message); S.push = await store.pushState(); } render(); },
  async pushtest() { try { const r = await store.notify({ type: 'test' }); toast(r && r.sent ? 'Test sent. It should arrive in a few seconds.' : 'Sent to the server. If nothing comes, allow reminders again.'); } catch (e) { toast('Could not send the test: ' + (e.message || e)); } render(); },
  howinst() { S.onb = true; S.onbFrom = 'settings'; },
  onbdone() { const from = S.onbFrom; S.onb = null; S.onbFrom = ''; store.local.set('onbDone', true); if (from === 'settings') S.tab = 'settings'; else { S.tab = 'home'; toast(S.push === 'on' || S.view === 'desk' ? `Welcome, ${NM(me())}. BETHAL is ready.` : 'BETHAL is ready. Allow reminders later in Settings.'); } }
};
function startOnb() { if (!store.local.get('onbDone', false)) { S.onb = true; S.onbFrom = ''; } }

/* ================= events ================= */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'noop') return;
  if (b.dataset.a === 'close' && ev.target !== b && !ev.target.closest('.xbtn')) return; // a tap inside the sheet is not a tap on the backdrop
  const f = A[b.dataset.a]; if (!f) return;
  const r = f({ v: b.dataset.v, d: b.dataset.d, w: b.dataset.w, id: b.dataset.id, el: b });
  if (!(r instanceof Promise)) render();
});
document.addEventListener('input', ev => {
  const k = ev.target.dataset.in; if (!k) return; const v = ev.target.value;
  if (k === 'shop') { S.shopText = v; const s = document.getElementById('sug'); if (s) s.innerHTML = sugHTML(); }
  else if (k === 'rule') S.ruleText = v;
  else if (k === 'head') S.newHead = v;
  else if (k.startsWith('nm.')) S.nm[k.slice(3)] = v;
  else if (k.startsWith('f.')) S.form[k.slice(2)] = v;
  else if (k.startsWith('ed.')) S.ed[k.slice(3)] = v;
  else if (k.startsWith('auth.')) S.auth[k.slice(5)] = v;
});
document.addEventListener('change', ev => { const t = ev.target.dataset.time; if (t && /^\d\d:\d\d$/.test(ev.target.value)) { setProf(t, ev.target.value); toast('Time saved.'); render(); } });
document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.id === 'shopIn') { ev.preventDefault(); A.shopadd(); render(); }
  if (ev.key === 'Enter' && ev.target.id === 'nmIng') { ev.preventDefault(); A.nmadd(); render(); }
  if (ev.key === 'Escape') { if (S.sheet) { A.close(); render(); } else if (S.dayOpen) { S.dayOpen = false; render(); } }
});
/* Changes from the other phone: draw again, but not while someone is typing */
let deferred = false;
const typing = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA/.test(a.tagName) && root().contains(a); };
store.onChange(() => { if (typing()) { deferred = true; return; } render(); });
document.addEventListener('focusout', () => setTimeout(() => { if (deferred && !typing()) { deferred = false; render(); } }, 50));
let lastDay = TODAY();
setInterval(() => { if (TODAY() !== lastDay) { lastDay = TODAY(); if (!typing()) render(); } }, 60e3);

/* links from a notification: ./?dinner=in, ?day=YYYY-MM-DD, ?tab=shop, ?info=appl */
function fromUrl() {
  const p = new URLSearchParams(location.search);
  if (p.get('day')) { S.tab = 'schedule'; S.sel = p.get('day'); S.mon = monOf(S.sel); S.dayOpen = S.view === 'phone'; }
  if (p.get('tab')) S.tab = p.get('tab');
  if (p.get('info')) S.info = p.get('info');
  const dn = p.get('dinner');
  if ((dn === 'in' || dn === 'out') && me()) { setDinner(TODAY(), me(), dn); store.notify({ type: 'dinner', d: TODAY(), v: dn }).catch(() => { }); toast(`Answered ${dn === 'in' ? 'In' : 'Out'} for dinner tonight. ${NM(other())} is told.`); S.tab = 'home'; }
  if ([...p.keys()].some(k => ['day', 'tab', 'info', 'dinner'].includes(k))) { ['day', 'tab', 'info', 'dinner'].forEach(k => p.delete(k)); window.history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '')); }
}

/* ================= start ================= */
if ('serviceWorker' in navigator && !store.DEMO) navigator.serviceWorker.register('./sw.js').catch(e => console.warn('BETHAL: service worker', e));
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.url) { window.history.replaceState(null, '', ev.data.url); fromUrl(); render(); } });
render();
/* a sign-in link made by the Night Shift (tools/make-link.js): ./?token_hash=…&type=magiclink signs in on opening.
   It points at BETHAL itself, so a WhatsApp preview only fetches the page and cannot use the link up. */
const linkIn = new URLSearchParams(location.search).get('token_hash') && !store.DEMO ? location.href : '';
if (linkIn) window.history.replaceState(null, '', location.pathname);
store.init().then(async () => {
  if (linkIn && !store.st.session) { S.auth.busy = true; render(); try { await store.useLink(linkIn); } catch (e) { S.auth.step = 'sent'; S.auth.link = ''; S.auth.err = e.message; } S.auth.busy = false; }
  S.view = view();
  if (store.st.me) { fromUrl(); if (store.st.session && !store.DEMO) startOnbIfNew(); }
  refreshPush(); render();
});
function startOnbIfNew() { if (!store.local.get('onbDone', false) && !store.DEMO) { S.onb = true; S.onbFrom = ''; } }
window.BETHAL = { S, A, render, store };   // for tests
