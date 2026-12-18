# BETHAL data contract

The app and the reminder sender both read this. Dates are `YYYY-MM-DD`, times `HH:MM`, all in South African time (Africa/Johannesburg, UTC+2, no daylight saving). `w` / `who` is `tino` or `jani`.

## Table `docs` (one row per thing)
| column | meaning |
|---|---|
| `id` text | random (`crypto.randomUUID()`) unless a fixed id is given below |
| `kind` | see the kinds below |
| `data` jsonb | the fields below |
| `owner` | `tino`, `jani` or null |
| `private` | true: only the owner can read or write it |
| `deleted` | true: removed (rows are never really deleted, so the other phone learns about it) |
| `created_at/by`, `updated_at/by` | set by the database |

## Kinds
- **entry** (schedule): `{kind:'away'|'maid'|'visit'|'appt'|'other', who:'tino'|'jani'|'house', from, to|null, note, rep:'none'|'week'|'2week'|'month', days:[0..6] (0=Sunday), skip:[dates], remind:'none'|'time'|'morning'|'evening', rto:'tino'|'jani'|'both'}`
  - *On a date:* `rep none`: from ≤ date ≤ (to or from). `week`: date ≥ from, weekday in days, not in skip. `2week`: as week, and the calendar week (Monday to Sunday) of date is an even number of weeks after the calendar week of from. `month`: date ≥ from, same day of the month, not in skip.
  - *Reminder:* repeats on each date; a non-repeating entry over several days only on its first day. `evening`: 18:00 the day before. `morning`: 07:00 on the day. `time`: the time in the note, else 07:00. Read: `10:30`, `17h30`, `3:30pm`, `7pm`, `7 p.m.`; `9.15` only when there is no time with : or h, and never a date (`18.12.2026`, `18/12`). 1:00 to 5:59 without am is the afternoon (`Dentist 3:30` = 15:30); `03:30` or `3:30am` is the night. To `rto` (both = both), if that person's `rem` is on.
- **dinner**, id `dinner:<d>:<w>`: `{d, w, v:'in'|'out'|null}`
- **dinrep**: `{w, dow, v}`: an answer that repeats every week on that weekday
  - *Dinner of w on d:* away entry of w on d → out; else the dinner row's v; else a dinrep for that weekday; else not answered.
- **item** (shopping): `{n, q, g, s, l:'house'|'food', for:[{m:mealId, d}], done}`
- **meal** (saved meals): `{name, ing:[names]}`
- **plan** (meal plan), id `plan:<d>:<slot>`: `{d, slot:'supper'|'lunch', meal:mealId|null}`
- **rulegroup**: `{h, sort}` · **rule**: `{g:groupId, t, sort}`
- **contact**: `{name, what, phone, icon}` · **appliance**: `{name, bought, until, remind}` · **note**: `{title, text}`
- **explan**, id `explan:<w>`, owner w, never private (so the other phone hears when it becomes private): `{shared}`. When shared is false, the other phone shows none of w's sessions.
- **exsession**, owner w, private as its plan: `{dow, t, at, remind}`
- **exdone**, id `exdone:<sessionId>:<d>`, owner w, private as its plan: `{s, d, done}`
- **profile**, id `profile:<w>`, owner w: `{vibe:'peach'|'char'|'earth', rem, eve, eveAt, dq, dqAt, list, ex, war}` (defaults: peach, true, true, '20:00', true, '16:00', false, true, true)

## Changes from two phones
A change waits on the phone (outbox) until the server takes it. No signal, a busy or paused server, or an expired login: it waits. A clear refusal (403, 400, 409): it is dropped, the app says so, and it is kept on that phone under `refused`. Before saving a change to something that already existed, the phone checks the server: if the other one changed it after this phone's copy, the newer change wins (by the time each change was made), and something the other one removed is not brought back by an older change.

## Table `people`: `user_id` → `who` (claimed once, at the first sign-in)
## Table `push_subs`: `endpoint, user_id, who, p256dh, auth, ua`

## Reminders (function `remind`, every 5 minutes, header `x-cron-secret`)
Each message is sent once (key in table `sent`), when its time falls in the last 60 minutes (so missed timer runs only make it late). If every send failed and no phone was dead (404/410), the key is freed and the next run tries again. Times just before midnight are sent by the 00:00 run (yesterday is checked too). Push messages live 1 hour.
1. Entry reminders (above).
2. *Tomorrow* at the person's `eveAt` if `eve` is on and tomorrow has entries: the entries and tomorrow's dinner.
3. *Dinner tonight?* at `dqAt` if `dq` is on, the person is not away and has not answered today. Actions In and Out.
4. *List*: if `list` is on, at most once an hour: "Jani added to the list: A, B and 2 more" for items the other one added since the last message.
5. *Exercise*: each session with `remind`, at its time on its weekday, to its owner if `ex` is on.
6. *Warranty*: at 09:00, 30 days before `until`, to both whose `war` is on, if `remind`.

## Messages from the app (function `notify`, signed-in)
`{type:'dinner', d, v}` → to the other one, only when d is today in South Africa, or one day either side (a phone abroad near midnight); sent later if the phone had no signal (within 3 hours): "Tino: In for dinner tonight". `{type:'cheer'}` → "Tino cheers you on". `{type:'test'}` → a test message to yourself.

## Push message (JSON the service worker shows)
`{title, body, url, tag, actions?:[{action:'in'|'out', title}]}`. A click opens `url`; the action `in`/`out` opens `./?dinner=in|out`.
