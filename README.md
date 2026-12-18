# BETHAL

Tino and Jani's house app: schedule (with dinner In or Out), shopping list, meal plan, house rules, house info and exercise. One web app for the phone and the computer, at **https://tinovil.github.io/bethal/**.

- **The look** comes from the agreed mockup (round 7): `css/look.css` and `js/look.js` are copied from it by `tools/extract-mockup.js`; `css/layout.css` makes it fill the screen.
- **The app**: `js/app.js` (pages and actions), `js/store.js` (data on the phone, offline outbox, live sync, sign-in, reminders), `js/rules.js` (shared with the reminder sender), `sw.js` (offline and notifications).
- **The server**: Supabase project `bethal`; see `supabase/README.md` and `CONTRACT.md`.
- **Keys**: only in `.env.local` (never in git) and Supabase's own secrets. `js/config.js` holds only public values.

## Tests
- `node tools/test-rules.js`: dinner, repeats and every reminder rule.
- `electron tools/test-app.js <phone|desk|signin> <outdir>`: the whole app with example data (`?demo=1`), every page and button.
- `electron tools/test-sync.js <outdir>`: two temporary logins against the real database: live sync both ways, private plans, offline and catching up. Removes its logins and data. Only runs before the first real sign-in.
- `node tools/test-db.js`: the database rules and the functions (also only before the first real sign-in).

Run Electron tests one at a time; Electron is `C:\Users\Tino Viljoen\Agent Office\node_modules\electron\dist\electron.exe`.
