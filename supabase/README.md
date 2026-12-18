# BETHAL server side (Supabase project `bethal`, ref pscrlsjldchygoxeoclx, London, Free plan)

## What is where
| Path | What |
|---|---|
| `migrations/0001_bethal.sql` | tables `docs`, `people`, `push_subs`, `sent`; rules (row level security); live updates; `ping()` |
| `functions/remind/` | every 5 minutes (timer): works out due reminders with the shared rules and sends each once |
| `functions/notify/` | asked by the app: dinner answer on the day, cheer, test message |
| `functions/_shared/rules.js` | a copy of `js/rules.js` (made by `tools/copy-shared.js`; never edit the copy) |
| `functions/_shared/push.ts` | Web Push with `npm:web-push`; removes dead phones (404/410) |
| `../.github/workflows/wake.yml` | daily ping so the free project never sleeps |
| `../CONTRACT.md` | the data contract |

## Secrets (names only; values in `../.env.local`, which git leaves out)
- `.env.local`: `SUPABASE_ACCESS_TOKEN` (30 days, made 18 Dec 2026), `SUPABASE_DB_PASSWORD`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` (public), `SUPABASE_SERVICE_KEY`, `VAPID_PUBLIC_KEY` (public), `VAPID_PRIVATE_KEY`, `CRON_SECRET`.
- Function secrets in Supabase: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET` (Supabase adds `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` itself).
- The timer job `bethal-remind` holds `CRON_SECRET` inside the database (cron.job), not in any file.

## Commands (from the BETHAL folder)
- Database change: add `migrations/000N_*.sql`, then `node tools/sb.js sql supabase/migrations/000N_*.sql`.
- Function secrets: `node tools/deploy.js secrets` (makes `CRON_SECRET` if missing).
- Deploy functions: `node tools/deploy.js functions` (copies the shared rules first).
- Timer: `node tools/cron.js` (after the secrets), then check `node tools/sb.js q "select status_code, created from net._http_response order by created desc limit 3"`.
- Sign-in settings: `node tools/auth-setup.js` (`templates` too, once a custom SMTP sender is set: the free plan's own email cannot change its text).

## Tests
- `node tools/test-rules.js`: the reminder and dinner rules, in memory.
- `node tools/test-db.js`: database rules and the functions with two temporary users; removes them after. Runs only while table `people` is empty (before the first real sign-in).
