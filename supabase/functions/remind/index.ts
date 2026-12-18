// Called every 5 minutes by the database timer (pg_cron + pg_net), with header x-cron-secret.
// Works out every reminder that is due (shared rules) and sends each one once.
import { dueMessages } from '../_shared/rules.js';
import { admin, sendTo } from '../_shared/push.ts';

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return new Response('refused', { status: 401 });
  const db = admin();
  // all docs (small: two people), page by page
  const docs: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('docs').select('*').range(from, from + 999);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    docs.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const { data: sentRows, error: e2 } = await db.from('sent').select('key,at').gte('at', new Date(Date.now() - 3 * 864e5).toISOString());
  if (e2) return Response.json({ error: e2.message }, { status: 500 });
  const sent = new Set((sentRows || []).map(r => r.key));
  const lastList: Record<string, string | null> = { tino: null, jani: null };
  for (const r of sentRows || []) {
    for (const w of ['tino', 'jani']) if (r.key.startsWith('list:' + w + ':') && (!lastList[w] || r.at > lastList[w]!)) lastList[w] = r.at;
  }
  const now = new Date();
  // 60 minutes: if the timer misses runs, a reminder still goes out late (once: the sent table) instead of never
  const due = dueMessages(docs as never, now, 60, { lastList });
  const out: unknown[] = [];
  for (const m of due) {
    if (sent.has(m.key)) continue;
    const { error } = await db.from('sent').insert({ key: m.key });
    if (error) { out.push({ key: m.key, skipped: error.message }); continue; } // another run took it
    const r = await sendTo(db, m.to, m);
    // nothing arrived and a phone is still there (not a dead one): free the key so the next run tries again
    if (r.sent === 0 && r.failed > r.removed) await db.from('sent').delete().eq('key', m.key);
    out.push({ key: m.key, to: m.to, ...r });
  }
  await db.from('sent').delete().lt('at', new Date(Date.now() - 60 * 864e5).toISOString());
  return Response.json({ at: now.toISOString(), docs: docs.length, due: due.length, sent: out });
});
