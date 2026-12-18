// Deploys the server side: copies the shared rules, sets the function secrets, deploys remind and notify.
// node tools/deploy.js [secrets] [functions]   (no argument: both)
// Secrets come from .env.local and go to Supabase through a temp file outside this folder, deleted at once.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const { env, setEnv, REF } = require('./sb.js');
const ROOT = path.join(__dirname, '..');
const what = process.argv.slice(2);
const all = !what.length;
const run = args => execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['--yes', 'supabase', ...args], {
  cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32',
  env: { ...process.env, SUPABASE_ACCESS_TOKEN: env().SUPABASE_ACCESS_TOKEN, SUPABASE_YES: '1' }
});
require('./copy-shared.js');
if (all || what.includes('secrets')) {
  if (!env().CRON_SECRET) setEnv('CRON_SECRET', crypto.randomBytes(24).toString('hex'));
  const e = env();
  const tmp = path.join(os.tmpdir(), 'bethal-secrets-' + crypto.randomBytes(6).toString('hex') + '.env');
  fs.writeFileSync(tmp, ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'CRON_SECRET'].map(k => k + '=' + e[k]).join('\n') + '\n');
  try { run(['secrets', 'set', '--env-file', tmp, '--project-ref', REF, '--yes']); }
  finally { fs.unlinkSync(tmp); }
}
if (all || what.includes('functions')) {
  run(['functions', 'deploy', 'remind', '--project-ref', REF, '--use-api', '--no-verify-jwt', '--yes']);
  run(['functions', 'deploy', 'notify', '--project-ref', REF, '--use-api', '--yes']);
}
console.log('deploy done');
