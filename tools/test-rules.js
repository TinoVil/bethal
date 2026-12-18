// Unit tests of js/rules.js (works in memory, touches nothing). node tools/test-rules.js
const path = require('path'), { pathToFileURL } = require('url');
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (got !== undefined ? ' -> ' + JSON.stringify(got).slice(0, 300) : '')); } };
// SAST wall clock -> UTC Date (SAST = UTC+2)
const U = (d, hm) => { const [y, m, dd] = d.split('-').map(Number), [h, mi] = hm.split(':').map(Number); return new Date(Date.UTC(y, m - 1, dd, h - 2, mi)); };
let n = 0;
const doc = (kind, data, more = {}) => Object.assign({ id: more.id || kind + '-' + (++n), kind, data, deleted: false, owner: null, private: false }, more);
const entry = (data, more) => doc('entry', Object.assign({ rep: 'none', skip: [], remind: 'none', rto: 'both' }, data), more);

(async () => {
  const R = await import(pathToFileURL(path.join(__dirname, '..', 'js', 'rules.js')).href);
  const { occurs, reminderDay, dinnerOf, timeInNote, dueMessages } = R;

  // occurs
  ok(occurs({ from: '2026-12-18' }, '2026-12-18') && !occurs({ from: '2026-12-18' }, '2026-12-19'), 'one day');
  const span = { from: '2026-12-21', to: '2026-12-23' };
  ok(occurs(span, '2026-12-21') && occurs(span, '2026-12-22') && occurs(span, '2026-12-23') && !occurs(span, '2026-12-24') && !occurs(span, '2026-12-20'), 'span of days');
  const maid = { from: '2026-11-03', rep: 'week', days: [2, 5], skip: ['2026-12-25'] };
  ok(occurs(maid, '2026-12-18') && occurs(maid, '2026-12-22'), 'weekly on Tue and Fri');
  ok(!occurs(maid, '2026-12-17'), 'weekly not on Thu');
  ok(!occurs(maid, '2026-10-30'), 'weekly not before it starts');
  ok(!occurs(maid, '2026-12-25'), 'weekly skipped date');
  const two = { from: '2026-12-01', rep: '2week', days: [2] };
  ok(occurs(two, '2026-12-01') && !occurs(two, '2026-12-08') && occurs(two, '2026-12-15') && !occurs(two, '2026-12-22') && occurs(two, '2026-12-29'), 'every 2 weeks');
  const mon = { from: '2026-11-05', rep: 'month' };
  ok(occurs(mon, '2026-12-05') && !occurs(mon, '2026-12-06') && occurs(mon, '2027-01-05') && !occurs(mon, '2026-10-05'), 'every month');
  ok(occurs({ from: '2026-12-18', rep: 'week' }, '2026-12-25'), 'weekly without days uses the first day');
  ok(reminderDay(span, '2026-12-21') && !reminderDay(span, '2026-12-22'), 'span reminds only on its first day');

  // dinner
  const dd = [
    entry({ kind: 'away', who: 'tino', from: '2026-12-21', to: '2026-12-23' }),
    doc('dinner', { d: '2026-12-18', w: 'jani', v: 'in' }, { id: 'dinner:2026-12-18:jani' }),
    doc('dinner', { d: '2026-12-22', w: 'tino', v: 'in' }, { id: 'dinner:2026-12-22:tino' }),
    doc('dinrep', { w: 'jani', dow: 4, v: 'out' }),
    doc('dinner', { d: '2026-12-24', w: 'jani', v: 'in' }, { id: 'dinner:2026-12-24:jani' }),
  ];
  ok(dinnerOf(dd, '2026-12-22', 'tino').v === 'out' && dinnerOf(dd, '2026-12-22', 'tino').why === 'Away', 'away counts as out, even when In was tapped');
  ok(dinnerOf(dd, '2026-12-18', 'jani').v === 'in', 'explicit answer');
  ok(dinnerOf(dd, '2026-12-17', 'jani').v === 'out' && /every Thursday/.test(dinnerOf(dd, '2026-12-17', 'jani').why), 'repeating answer (Out every Thursday)', dinnerOf(dd, '2026-12-17', 'jani'));
  ok(dinnerOf(dd, '2026-12-24', 'jani').v === 'in', 'explicit answer beats the repeat');
  ok(dinnerOf(dd, '2026-12-18', 'tino').v === null, 'not answered');
  ok(R.dinnerStatus(dd, '2026-12-18').k === 'open', 'status open');

  // time in note
  const T = [['Dentist at 10:30', '10:30'], ['Car service, drop off at 7:30', '07:30'], ['Flight 17h30', '17:30'], ['Hair 9.15', '09:15'], ['No time here', null], ['Room 1234', null], ['Yoga workshop', null]];
  for (const [t, w] of T) ok(timeInNote(t) === w, 'time in "' + t + '"', timeInNote(t));
  // added after the System Audit, 18 Dec: am/pm, afternoon hours, dates are not times
  const T2 = [['Dentist 3:30', '15:30'], ['Dentist 03:30', '03:30'], ['Pick up 3:30am', '03:30'], ['Dinner 7pm', '19:00'], ['Dinner 7 pm', '19:00'], ['Party 7:30 p.m.', '19:30'],
    ['Lunch 12pm', '12:00'], ['Feed 12am', '00:00'], ['Meeting 11am', '11:00'], ['Plumber 18.12.2026', null], ['Plumber 18/12 at 10:00', '10:00'], ['Due 18.12 at 9h00', '09:00'],
    ['Hair 9.15', '09:15'], ['Flight 17h30', '17:30'], ['Bring 2 plates', null], ['Room 12 am I right', '00:00'], ['Wake 6:00', '06:00'], ['Run 5:45', '17:45']];
  for (const [t, w] of T2) ok(timeInNote(t) === w, 'time in "' + t + '"', timeInNote(t));
  // every 2 weeks on several days counts calendar weeks (Monday to Sunday)
  const two2 = { from: '2026-12-04', rep: '2week', days: [2, 5] };   // starts on a Friday
  ok(occurs(two2, '2026-12-04') && occurs(two2, '2026-12-01') === false && !occurs(two2, '2026-12-08') && !occurs(two2, '2026-12-11') && occurs(two2, '2026-12-15') && occurs(two2, '2026-12-18'), 'every 2 weeks on Tue and Fri: the same calendar weeks');
  // just before midnight: the 00:00 run still sends what was due at 23:56 to 23:59
  const exLate = doc('exsession', { t: 'Late walk', dow: 5, at: '23:58', remind: true }, { owner: 'tino' });
  ok(dueMessages([exLate], U('2026-12-19', '00:00')).some(m => m.key === 'ex:' + exLate.id + ':2026-12-18'), 'exercise at 23:58 is sent by the 00:00 run');
  const profLate = doc('profile', { dq: true, dqAt: '23:57' }, { id: 'profile:jani' });
  ok(dueMessages([profLate], U('2026-12-19', '00:00')).some(m => m.key === 'dinnerq:jani:2026-12-18'), 'dinner question at 23:57 is sent by the 00:00 run');
  const profEve = doc('profile', { eve: true, eveAt: '23:59' }, { id: 'profile:tino' });
  const tmrEntry = entry({ from: '2026-12-19', kind: 'maid', who: 'house' });
  ok(dueMessages([profEve, tmrEntry], U('2026-12-19', '00:00')).some(m => m.key === 'tomorrow:tino:2026-12-19'), 'tomorrow summary at 23:59 is sent by the 00:00 run, about the right day');
  ok(!dueMessages([profEve, tmrEntry], U('2026-12-19', '00:20')).some(m => m.key.startsWith('tomorrow:')), 'and not again later');

  // reminders
  const keys = (ms) => ms.map(m => m.key + '>' + m.to.join('+'));
  const has = (ms, part, to) => ms.some(m => m.key.includes(part) && (!to || m.to.join('+') === to));
  const appt = entry({ kind: 'appt', who: 'jani', from: '2026-12-19', note: 'Dentist', remind: 'evening', rto: 'jani' }, { id: 'appt1' });
  // a wider window (the server uses 60 minutes) sends a missed reminder late; the sent table keeps it to once
  ok(has(dueMessages([appt], U('2026-12-18', '18:50'), 60), 'appt1:2026-12-19:evening', 'jani'), 'a missed reminder is still sent within the hour');
  ok(!dueMessages([appt], U('2026-12-18', '19:05'), 60).length, 'but not after the hour');
  ok(has(dueMessages([appt], U('2026-12-18', '18:05')), 'appt1:2026-12-19:evening', 'jani'), 'evening before, at 18:00, to Jani');
  ok(!dueMessages([appt], U('2026-12-18', '18:20')).length, 'evening reminder outside the 15-minute window');
  ok(!dueMessages([appt], U('2026-12-18', '17:59')).length, 'evening reminder not early');
  const visit = entry({ kind: 'visit', who: 'house', from: '2026-12-18', note: 'Friends', remind: 'morning', rto: 'both' }, { id: 'v1' });
  ok(has(dueMessages([visit], U('2026-12-18', '07:10')), 'v1:2026-12-18:morning', 'tino+jani'), 'morning of the day, to both');
  const hair = entry({ kind: 'appt', who: 'tino', from: '2026-12-18', note: 'Haircut at 17:30', remind: 'time', rto: 'tino' }, { id: 'h1' });
  const hm = dueMessages([hair], U('2026-12-18', '17:31'));
  ok(has(hm, 'h1:2026-12-18:time', 'tino') && /17:30/.test(hm[0].title), 'at the time from the note', hm);
  ok(!dueMessages([hair], U('2026-12-18', '07:05')).length, 'no 07:00 message when the note has a time');
  const notime = entry({ kind: 'appt', who: 'tino', from: '2026-12-18', note: 'Call the bank', remind: 'time', rto: 'tino' }, { id: 'nt' });
  ok(has(dueMessages([notime], U('2026-12-18', '07:03')), 'nt:2026-12-18:time'), 'at the time without a time: 07:00');
  const away = entry({ kind: 'away', who: 'tino', from: '2026-12-21', to: '2026-12-23', note: 'Johannesburg', remind: 'evening', rto: 'both' }, { id: 'a1' });
  ok(has(dueMessages([away], U('2026-12-20', '18:05')), 'a1:2026-12-21:evening', 'tino+jani'), 'away span: the evening before the first day');
  ok(!dueMessages([away], U('2026-12-21', '18:05')).length, 'away span: not before the other days');
  const wk = entry({ kind: 'maid', who: 'house', from: '2026-11-03', rep: 'week', days: [2, 5], note: 'Maid', remind: 'evening', rto: 'both' }, { id: 'm1' });
  ok(has(dueMessages([wk], U('2026-12-17', '18:01')), 'm1:2026-12-18:evening'), 'repeat: each date gets its reminder');
  const late = entry({ kind: 'other', who: 'tino', from: '2026-12-18', note: 'Check the gate at 23:55', remind: 'time', rto: 'tino' }, { id: 'late' });
  ok(has(dueMessages([late], U('2026-12-19', '00:05')), 'late:2026-12-18:time'), 'window across midnight (run after 00:00 still sends 23:55)', keys(dueMessages([late], U('2026-12-19', '00:05'))));
  ok(has(dueMessages([late], U('2026-12-18', '23:56')), 'late:2026-12-18:time'), 'late reminder on its own day');

  // profile switches
  const pj = doc('profile', { rem: false }, { id: 'profile:jani', owner: 'jani' });
  ok(!dueMessages([appt, pj], U('2026-12-18', '18:05')).length, 'entry reminders off for Jani');
  ok(has(dueMessages([visit, pj], U('2026-12-18', '07:05')), 'v1', 'tino'), 'to both, but only Tino has them on');

  // tomorrow summary
  const tm = dueMessages([visit, entry({ kind: 'maid', who: 'house', from: '2026-12-19', note: 'Maid comes' })], U('2026-12-18', '20:05'));
  ok(has(tm, 'tomorrow:tino:2026-12-19') && has(tm, 'tomorrow:jani:2026-12-19'), 'tomorrow summary at 20:00 to both', keys(tm));
  ok(!dueMessages([visit], U('2026-12-18', '20:05')).some(m => m.key.startsWith('tomorrow')), 'no tomorrow summary when tomorrow is empty');
  const pt = doc('profile', { eve: true, eveAt: '19:00' }, { id: 'profile:tino', owner: 'tino' });
  ok(has(dueMessages([pt, entry({ kind: 'maid', who: 'house', from: '2026-12-19' })], U('2026-12-18', '19:02')), 'tomorrow:tino') , 'tomorrow summary at the person\'s own time');

  // dinner question
  const dq = dueMessages([doc('dinner', { d: '2026-12-18', w: 'tino', v: 'in' }, { id: 'dinner:2026-12-18:tino' })], U('2026-12-18', '16:05'));
  ok(has(dq, 'dinnerq:jani:2026-12-18') && !has(dq, 'dinnerq:tino') && dq.find(m => m.key.startsWith('dinnerq')).actions.length === 2, 'dinner question only to who has not answered, with In and Out', keys(dq));
  const awayToday = entry({ kind: 'away', who: 'jani', from: '2026-12-17', to: '2026-12-19' });
  ok(!has(dueMessages([awayToday], U('2026-12-18', '16:05')), 'dinnerq:jani'), 'no dinner question when away');
  ok(!has(dueMessages([doc('profile', { dq: false }, { id: 'profile:jani', owner: 'jani' })], U('2026-12-18', '16:05')), 'dinnerq:jani'), 'dinner question switched off');

  // list
  const now = U('2026-12-18', '12:00');
  const item = (by, minsAgo, more = {}) => doc('item', Object.assign({ n: 'Item ' + (++n), done: false }, more), { created_by: by, created_at: new Date(now - minsAgo * 60e3).toISOString() });
  const plist = doc('profile', { list: true }, { id: 'profile:tino', owner: 'tino' });
  const L1 = dueMessages([plist, item('jani', 10), item('jani', 20), item('jani', 30)], now, 15, {});
  ok(has(L1, 'list:tino', 'tino') && /and 1 more/.test(L1[0].body), 'list: Tino told what Jani added', L1);
  ok(!dueMessages([plist, item('tino', 10)], now).some(m => m.list), 'list: not for his own items');
  ok(!dueMessages([plist, item('jani', 10)], now, 15, { lastList: { tino: new Date(now - 30 * 60e3).toISOString() } }).some(m => m.list), 'list: at most once an hour');
  ok(!dueMessages([plist, item('jani', 100)], now, 15, { lastList: { tino: new Date(now - 90 * 60e3).toISOString() } }).some(m => m.list), 'list: only items since the last message');
  ok(dueMessages([plist, item('jani', 10)], now, 15, { lastList: { tino: new Date(now - 90 * 60e3).toISOString() } }).some(m => m.list), 'list: new items after an hour');
  ok(!dueMessages([item('tino', 10)], now).some(m => m.list), 'list: off by default (Jani)');
  ok(!dueMessages([plist, item('jani', 10, { done: true })], now).some(m => m.list), 'list: ticked items do not count');

  // exercise
  const ses = doc('exsession', { dow: 5, t: 'Gym: full body', at: '06:00', remind: true }, { owner: 'tino', id: 's1' });
  ok(has(dueMessages([ses], U('2026-12-18', '06:05')), 'ex:s1:2026-12-18', 'tino'), 'exercise on its weekday, to its owner');
  ok(!dueMessages([ses], U('2026-12-17', '06:05')).length, 'exercise not on other days');
  ok(!dueMessages([ses, doc('profile', { ex: false }, { id: 'profile:tino', owner: 'tino' })], U('2026-12-18', '06:05')).length, 'exercise reminders switched off');

  // warranty
  const ap = doc('appliance', { name: 'Washing machine', until: '2027-01-17', remind: true }, { id: 'ap1' });
  ok(has(dueMessages([ap], U('2026-12-18', '09:05')), 'war:ap1', 'tino+jani'), 'warranty 30 days before, at 09:00');
  ok(!dueMessages([ap], U('2026-12-19', '09:05')).length, 'warranty only once');
  ok(!dueMessages([doc('appliance', { name: 'x', until: '2027-01-17', remind: false })], U('2026-12-18', '09:05')).length, 'warranty reminder off');

  // deleted docs do nothing
  ok(!dueMessages([Object.assign({}, appt, { deleted: true })], U('2026-12-18', '18:05')).length, 'deleted entries send nothing');

  console.log((fail ? 'FAILED' : 'ALL PASSED') + ': ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
