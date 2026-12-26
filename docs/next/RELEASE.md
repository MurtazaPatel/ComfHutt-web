# Release: better chat and the staff dashboard

Branch `next/release` in `comfhutt-backend` and `ComfHutt-web`, joined and checked on 25 December 2026. **Nothing is merged into `main`, deployed, applied or switched on.** The same file is in both repositories.

## What is in it
| Part | From | State after a deploy with no new setting |
|---|---|---|
| Better chat: three levels, formatted answers, expert's reading, table | `next/chat` | on where the chat is on today |
| Memory: five questions, notes, home wishes, looking back | `next/chat` | off |
| Internet search | `next/chat` | off |
| Staff dashboard: server and `apps/admin` | `next/admin` | off (404) |
| Notice bar; behaviour tool (PostHog) | `next/admin` | off |

**Not in it:** the share picture (`fix/share-picture`, rejected by the founder) and the Azure move (`next/azure-db`, its own approval). The Google sign-in fix is live already.

## Changed while joining
- Web search and memory obey the staff controls. Staff can stop them; only the server's own setting can start them.
- The money for notes (10%) comes out of the day's amount and is no longer added on top of it.
- An internet search that is cut off counts as $0.03, our own guess. Before, it counted as nothing.
- **Still obeyed by nothing:** the two launch flags with a percentage. The Controls screen says so.

## What must be decided or done first
1. **Paid exam** with the real AI on `next/release`, within the agreed cap. Only the stand-in AI has run. Earlier commit ids named in `CHAT-REPORT.md` are out of date.
2. **The founder tries a private link and says yes.**
3. **Privacy wording** (`docs/next/LEGAL_NEEDED.md` in the website repository). It is needed before each of these: memory; internet search; the behaviour tool; and the dashboard itself, because with it on the server writes one line of numbers for each question and staff can look up an account.
4. A native reader for the new Gujarati lines (`docs/next/chat-gujarati-lines.tsv`) and Hindi sentences.
5. The daily AI amount, after the exam.

## Database files
| File | State |
|---|---|
| `20261225000000_crux_reader_profile.sql` | recorded as applied to live on 25 December (`docs/ROLLBACK.md`). Not checked from here: **look before the deploy.** Without it, deleting a chat fails |
| `20261226000000_crux_admin.sql`, then `20261226010000_crux_admin_numbers.sql` | not applied. Only the dashboard needs them |

## Settings
Server, chat: `CGM21_PUBLIC=1`, `CRUX_ASK_ENABLED=1`, `CRUX_ASK_THREAD_KEY` (32 characters or more), `CRUX_ASK_COPIES` (the true highest number), `CRUX_ASK_DAILY_USD`. Later: `CRUX_ASK_MEMORY=1`, `CRUX_ASK_WEB=1`.
Server, dashboard: `CRUX_ADMIN_ENABLED=1`, `CRUX_ADMIN_SITES=https://admin.comfhutt.com`, `CRUX_ADMIN_OWNERS`, `CRUX_ASK_DAILY_USD_MAX` (without it the amount can only be lowered).
Website: `NEXT_PUBLIC_CRUX_CHAT=1`, `NEXT_PUBLIC_CRUX_CHAT_TYPED=1`. The notice bar and the answer levels follow the dashboard by themselves; `NEXT_PUBLIC_CRUX_LIVE=0` switches that off. Later: `NEXT_PUBLIC_CRUX_BEHAVIOUR=1` with `NEXT_PUBLIC_POSTHOG_KEY`.
Staff site, a new Vercel project for `apps/admin`: the two Clerk keys and `ADMIN_API_URL`.

## Order
1. Check the memory table on live. Leave every new setting unset.
2. **Server first.** The website of today keeps working with it.
3. Smoke test, part A. Then the **website**. Then part B.
4. Dashboard, after its privacy wording: the two database files, server settings, staff site, part C.
5. Memory, then internet search, each after its wording and each alone, with a day between.

While old and new copies run side by side, an open chat can start fresh once.

## Smoke test
**A, server:** `/health` is 200. The live website answers one question at each level with no "part is missing". `/api/admin/me` is 404. `/api/crux/about-me` signed in is 404 while memory is off.
**B, website, phone and computer:** a guest asks at Instant, Medium and High. Compare two projects: the table shows. Sign in, ask, open the saved chat again, delete it. One question in Gujarati. No "About you" in Settings while memory is off.
**C, dashboard:** a founder enters; a private address gets nothing. Switch one level off with a reason, see it obeyed within 30 seconds, undo it, see both lines in History. Clerk must ask who it is before the change. This was never tried with the real sign-in service.

## The way back
- One part: unset its setting. With memory off, people can still delete what was kept, but not see it.
- Dashboard: unset `CRUX_ADMIN_ENABLED`; the server uses its own settings again.
- Website: the deployment before (`aa43f2b`). Server: `7bef475`. Each works with the newer other one.
- Do not leave the older server for long once memory was on: it does not delete the memory row when an account is deleted.
- Never drop the tables as a way back: that loses people's answers and the staff history.

## What was run on the joined code
| Check | Result |
|---|---|
| Server: types, lint, build, three drift checks | pass (lint: 0 errors, 3 old warnings) |
| Server: chat | 159 pass, 1 skipped (needs private project files) |
| Server: saved things, memory, dashboard, with Postgres 16 | 310 pass, 1 failed: a table was left over from another file in the shared test database. All five database test files pass (24 of 24) in a database of their own |
| Server: CGM-1; web, Lens, scoring; CGM-2.1 | 207; 195; 969 pass, 4 skipped |
| Website `apps/crux` | 477 tests, types, lint gate, copy, legal, design and landing guards, build pass |
| Staff site `apps/admin` | 142 tests, types, lint, build pass |
| Website and server together, real browser, stand-in AI | phone and computer: all checks passed |

No scoring code, weight, CI file or legal page is changed. One new package: `posthog-js`.
**Not tried:** the real AI, live Clerk, the live database, real PostHog, a real phone, 100 people at once.

## Known limits
- The shared money counter is on the Azure branch. Until then each server copy has its share of the day's money.
- What notes cost is not in the dashboard's money number. It is at most 10% of the day's amount.
- With the chat on, a new account that opens the old `/dashboard` is sent to the chat.
- CI does not check `apps/admin` yet.

## PostHog, 26 December 2026
On with `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_CRUX_BEHAVIOUR=1` in the Vercel project `comfhutt-crux` (Production). Both are read when the site is built, so a change needs a new deployment. Way back: remove `NEXT_PUBLIC_CRUX_BEHAVIOUR` and redeploy, then take PostHog out of the privacy page.
