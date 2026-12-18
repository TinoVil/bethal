// Messages the app asks for: a dinner answer given on the day, a cheer, a test. Signed-in callers only.
import { createClient } from 'npm:@supabase/supabase-js@2.120.1';   // pinned: the same as vendor/supabase.js
import { dinnerOf, sast, NAMES } from '../_shared/rules.js';
import { admin, sendTo } from '../_shared/push.ts';

const ORIGINS = ['https://tinovil.github.io', 'http://localhost:8765'];
function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const reply = (b: unknown, status = 200) => Response.json(b, { status, headers: h });
  const auth = req.headers.get('Authorization') || '';
  const user = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await user.auth.getUser();
  if (!u || !u.user) return reply({ error: 'not signed in' }, 401);
  const db = admin();
  const { data: p } = await db.from('people').select('who').eq('user_id', u.user.id).maybeSingle();
  if (!p) return reply({ error: 'no name claimed' }, 403);
  const me = p.who as 'tino' | 'jani', other = me === 'tino' ? 'jani' : 'tino';
  let body: { type?: string; d?: string; v?: string } = {};
  try { body = await req.json(); } catch { /* empty */ }

  if (body.type === 'test') return reply(await sendTo(db, [me], { title: 'BETHAL test', body: 'Reminders reach this phone.', url: './?tab=settings', tag: 'test' }));
  if (body.type === 'cheer') return reply(await sendTo(db, [other], { title: NAMES[me] + ' cheers you on', body: 'Keep going!', url: './?tab=ex', tag: 'cheer' }));
  if (body.type === 'dinner') {
    // "today" on the phone: the phone's own date may be a day off South Africa's when one of them is abroad near midnight
    const now = new Date(), near = [-1, 0, 1].map(k => sast(new Date(now.getTime() + k * 864e5)).date);
    if (!body.d || !near.includes(body.d)) return reply({ skipped: 'not today' });
    const today = body.d;
    if (body.v !== 'in' && body.v !== 'out') return reply({ skipped: 'answer taken back' });
    const { data: docs } = await db.from('docs').select('*').in('kind', ['entry', 'dinner', 'dinrep']);
    const o = dinnerOf((docs || []) as never, today, other);
    const both = body.v === 'in' && o.v === 'in';
    const text = both ? 'You are both in. Dinner together.' : !o.v ? 'Tap to answer.' : 'You are ' + (o.v === 'in' ? 'in' : 'out') + '.';
    return reply(await sendTo(db, [other], {
      title: NAMES[me] + ': ' + (body.v === 'in' ? 'In' : 'Out') + ' for dinner tonight', body: text, url: './?tab=home', tag: 'dinner-' + me,
      actions: !o.v ? [{ action: 'in', title: 'In' }, { action: 'out', title: 'Out' }] : undefined,
    }));
  }
  return reply({ error: 'unknown type' }, 400);
});
