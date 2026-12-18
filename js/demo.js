// Example data for demo mode (?demo=1) only: the tests use it. Never sent anywhere.
import { iso, add, dow } from './rules.js';
export function demoDocs() {
  const T = iso(new Date()), now = new Date().toISOString();
  const out = [];
  const d = (id, kind, data, by, extra) => out.push(Object.assign({ id, kind, data, owner: null, private: false, deleted: false, created_at: now, created_by: by || 'tino', updated_at: now, updated_by: by || 'tino' }, extra || {}));
  d('e1', 'entry', { kind: 'maid', who: 'house', from: add(T, -30), to: null, note: 'Maid comes, 8:00 to 15:00', rep: 'week', days: [2, 5], skip: [], remind: 'evening', rto: 'both' }, 'jani');
  d('e2', 'entry', { kind: 'away', who: 'tino', from: add(T, 3), to: add(T, 5), note: 'Johannesburg, client visit', rep: 'none', days: [], skip: [], remind: 'evening', rto: 'both' });
  d('e3', 'entry', { kind: 'appt', who: 'jani', from: add(T, 4), to: null, note: 'Dentist at 10:30', rep: 'none', days: [], skip: [], remind: 'time', rto: 'jani' }, 'jani');
  d('e4', 'entry', { kind: 'visit', who: 'house', from: add(T, 1), to: null, note: 'Friends for a braai at 18:00', rep: 'none', days: [], skip: [], remind: 'morning', rto: 'both' });
  d('e5', 'entry', { kind: 'appt', who: 'tino', from: T, to: null, note: 'Haircut at 17:30', rep: 'none', days: [], skip: [], remind: 'time', rto: 'tino' });
  d('dinner:' + T + ':jani', 'dinner', { d: T, w: 'jani', v: 'in' }, 'jani');
  d('dinner:' + add(T, 1) + ':tino', 'dinner', { d: add(T, 1), w: 'tino', v: 'in' });
  d('dinner:' + add(T, 1) + ':jani', 'dinner', { d: add(T, 1), w: 'jani', v: 'in' }, 'jani');
  d('dr1', 'dinrep', { w: 'jani', dow: 4, v: 'out' }, 'jani');
  d('m1', 'meal', { name: 'Fish tacos', ing: ['Hake fillets', 'Tortillas', 'Avocados', 'Limes', 'Coriander'] });
  d('m2', 'meal', { name: 'Thai green curry', ing: ['Chicken thighs', 'Coconut milk', 'Green curry paste', 'Basmati rice', 'Baby spinach'] }, 'jani');
  d('m3', 'meal', { name: 'Spaghetti bolognese', ing: ['Mince', 'Spaghetti', 'Tomato passata', 'Onions', 'Garlic'] });
  d('plan:' + T + ':supper', 'plan', { d: T, slot: 'supper', meal: 'm1' });
  d('plan:' + add(T, 1) + ':supper', 'plan', { d: add(T, 1), slot: 'supper', meal: 'm3' });
  d('plan:' + add(T, 2) + ':supper', 'plan', { d: add(T, 2), slot: 'supper', meal: 'm2' }, 'jani');
  const it = (id, n, q, g, s, l, f, done, by) => d(id, 'item', { n, q, g, s, l, for: f || [], done: !!done }, by);
  it('i1', 'Bananas', '6', 'Fruit and vegetables', 'Woolworths', 'food', [], 0, 'jani');
  it('i2', 'Hake fillets', '4', 'Meat and fish', 'Woolworths', 'food', [{ m: 'm1', d: T }], 0, 'jani');
  it('i3', 'Milk', '2 l', 'Dairy and eggs', 'Checkers', 'food', [], 1);
  it('i4', 'Dishwasher tablets', '', 'Cleaning', 'Checkers', 'house', [], 0, 'jani');
  it('i5', 'Light bulbs E27', '4', 'House and garden', 'Builders', 'house', [], 0);
  d('rulegroup:kitchen', 'rulegroup', { h: 'Kitchen', sort: 1 });
  d('rulegroup:guests', 'rulegroup', { h: 'Guests', sort: 2 });
  d('r1', 'rule', { g: 'rulegroup:kitchen', t: 'Dishes go in the dishwasher before bed.', sort: 1 }, 'jani');
  d('r2', 'rule', { g: 'rulegroup:guests', t: 'Shoes off inside.', sort: 1 }, 'jani');
  d('c1', 'contact', { name: 'Plumber', what: 'Comes when called', phone: '000 000 0000', icon: 'tool' });
  d('a1', 'appliance', { name: 'Fridge', bought: '2025-03', until: add(T, 400), remind: true });
  d('a2', 'appliance', { name: 'Washing machine', bought: '2024-01', until: add(T, 20), remind: true });
  d('n1', 'note', { title: 'Bin day', text: 'Thursday morning. Bins out on Wednesday night.' });
  d('explan:tino', 'explan', { shared: false }, 'tino', { owner: 'tino' });   // the plan's on/off is always shared; the sessions stay private
  d('explan:jani', 'explan', { shared: true }, 'jani', { owner: 'jani' });
  d('s1', 'exsession', { dow: dow(T), t: 'Run 5 km', at: '06:15', remind: true }, 'tino', { owner: 'tino', private: true });
  d('s2', 'exsession', { dow: dow(T), t: 'Pilates', at: '18:00', remind: true }, 'jani', { owner: 'jani' });
  d('profile:tino', 'profile', { vibe: 'peach' }, 'tino', { owner: 'tino' });
  d('profile:jani', 'profile', { vibe: 'char' }, 'jani', { owner: 'jani' });
  return out;
}
