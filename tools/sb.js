// Small helper for the Supabase Management API. Reads keys from .env.local and never prints secrets.
// node tools/sb.js sql <file.sql>        run a SQL file on the project
// node tools/sb.js q "<sql>"             run one query, print rows as JSON
// node tools/sb.js keys                  save the anon + service keys to .env.local (prints only the public anon key)
// node tools/sb.js auth '<json>'         PATCH the auth settings
// node tools/sb.js authget <field,...>   print chosen auth settings
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const ENVF = path.join(ROOT, '.env.local');
const REF = 'pscrlsjldchygoxeoclx';
function env() {
  const o = {};
  for (const l of fs.readFileSync(ENVF, 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  return o;
}
function setEnv(k, v) {
  let t = fs.readFileSync(ENVF, 'utf8');
  const re = new RegExp('^' + k + '=.*$', 'm');
  t = re.test(t) ? t.replace(re, k + '=' + v) : t.replace(/\s*$/, '') + '\n' + k + '=' + v + '\n';
  fs.writeFileSync(ENVF, t);
}
async function api(method, p, body) {
  const r = await fetch('https://api.supabase.com/v1/projects/' + REF + p, {
    method, headers: { Authorization: 'Bearer ' + env().SUPABASE_ACCESS_TOKEN, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const t = await r.text();
  if (!r.ok) throw new Error(method + ' ' + p + ' -> ' + r.status + ' ' + t.slice(0, 500));
  try { return JSON.parse(t); } catch { return t; }
}
const sql = q => api('POST', '/database/query', { query: q });
module.exports = { api, sql, env, setEnv, REF };
if (require.main === module) (async () => {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'sql') { await sql(fs.readFileSync(arg, 'utf8')); console.log('OK', path.basename(arg)); }
  else if (cmd === 'q') console.log(JSON.stringify(await sql(arg), null, 1));
  else if (cmd === 'keys') {
    const ks = await api('GET', '/api-keys?reveal=true');
    const anon = ks.find(k => k.name === 'anon'), svc = ks.find(k => k.name === 'service_role');
    setEnv('SUPABASE_URL', 'https://' + REF + '.supabase.co');
    setEnv('SUPABASE_ANON_KEY', anon.api_key); setEnv('SUPABASE_SERVICE_KEY', svc.api_key);
    console.log('anon (public):', anon.api_key); console.log('service key saved to .env.local');
  }
  else if (cmd === 'auth') { await api('PATCH', '/config/auth', JSON.parse(arg)); console.log('auth settings changed'); }
  else if (cmd === 'authget') { const a = await api('GET', '/config/auth'); const o = {}; for (const k of arg.split(',')) o[k] = a[k]; console.log(JSON.stringify(o, null, 1)); }
  else console.log('unknown command');
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
