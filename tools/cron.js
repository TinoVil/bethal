// Sets up the database timer: every 5 minutes, call the remind function with the secret header.
// Run after `node tools/deploy.js secrets` (CRON_SECRET must be in .env.local and in the function secrets).
// The SQL is built in memory, so the secret never lands in a file of the repo.
const { sql, env, REF } = require('./sb.js');
(async () => {
  const s = env().CRON_SECRET;
  if (!s) throw new Error('CRON_SECRET is not in .env.local yet: run node tools/deploy.js secrets first');
  if (!/^[0-9a-f]+$/.test(s)) throw new Error('unexpected CRON_SECRET format');
  await sql('create extension if not exists pg_cron; create extension if not exists pg_net;');
  await sql(`do $$ begin perform cron.unschedule('bethal-remind'); exception when others then null; end $$;`);
  await sql(`select cron.schedule('bethal-remind', '*/5 * * * *', $c$
    select net.http_post(
      url := 'https://${REF}.supabase.co/functions/v1/remind',
      headers := jsonb_build_object('Content-Type','application/json','x-cron-secret','${s}'),
      body := '{}'::jsonb, timeout_milliseconds := 20000);
  $c$);`);
  const j = await sql(`select jobname, schedule, active from cron.job where jobname='bethal-remind'`);
  console.log('timer:', JSON.stringify(j));
  console.log('Wait 5 minutes, then: node tools/sb.js q "select status_code, left(content::text,200) c, created from net._http_response order by created desc limit 3"');
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
