# Staff dashboard: report

Branch `next/admin` in both repositories. 25 December 2026. Nothing is merged, deployed or applied to a database. Everything is **off** until the settings below are made.
Pictures of every screen, with invented data only: `docs/next/admin-screens/` in the website repository.

## What was built
| Part | Where |
|---|---|
| Server: door, roles, history, controls, numbers, warnings, health | backend `src/modules/admin/`, `src/routes/admin.ts`, `src/routes/admin-live.ts` |
| Database, files only | `20261226000000_crux_admin.sql`, `20261226010000_crux_admin_numbers.sql`, each with a way back in `down/` |
| Staff site for admin.comfhutt.com | website repository, `apps/admin` |
| Notice bar, and the behaviour tool behind a visitor's choice | `apps/crux/src/components/site`, `src/lib/live`, `src/lib/behaviour` |

Screens: Overview, Behaviour, Chat, Projects and engine, Controls, People, History, Health, and two small ones the roles need: Support, and Notes and tasks.

## Who gets in
At every request the server asks three things anew: a live session of the **admin** site, at most 12 hours old; a confirmed **primary** address ending exactly in `@comfhutt.com`; an active line in `crux_staff`.
Anybody else gets the same 404 as for an address that does not exist, and so does a staff member whose role is not enough. If the sign-in service or the database does not answer, the door stays shut.
A session of the public site opens nothing here. An address is tied to the first account that uses it. Changes, and looking up a buyer, need a proof of identity from the last 10 minutes.

## Roles
One table in the code (`permissions.ts`). What is not named is not allowed.

| May | Owner | Admin | Analyst | Support | Intern |
|---|---|---|---|---|---|
| See the overview | Yes | Yes | Yes | No | Yes |
| See what the AI costs | Yes | Yes | Yes | No | No |
| See how visitors use the site | Yes | Yes | Yes | No | Yes |
| See chat numbers | Yes | Yes | Yes | No | Yes |
| See projects, runs and weights | Yes | Yes | Yes | No | No |
| Hide or restore a project, choose a run, ask for a new grade | Yes | Yes | No | No | No |
| See and change the controls | Yes | Yes | No | No | No |
| Change the daily AI money | Yes | No | No | No | No |
| See and change staff | Yes | No | No | No | No |
| See the history | Yes | Yes | No | No | No |
| See health | Yes | Yes | Yes | No | No |
| Export numbers | Yes | Yes | Yes | No | No |
| Look up one buyer's account | Yes | No | No | Yes | No |
| Read feedback | Yes | Yes | No | Yes | No |
| Notes and tasks | Yes | Yes | Yes | Yes | Yes |

**Proof.** `test/admin/door.test.ts` holds this table a second time, written by hand, and tries all five roles on every address over HTTP: refused means 404 and nothing changed. A new address without a line in the test fails.
Staff and settings are also checked inside the database functions, so a fault in our server code alone cannot let an admin change money or staff. `wiring.test.ts` tries the door in the real app with real signed tokens.

## Controls
Chat, each answer level, web search, memory, daily AI money, free questions a day, notice bar, two launch flags with a percentage. A change needs a reason, is refused if somebody changed the setting meanwhile, and can be undone with one click.
Each server copy reads the settings every 10 seconds; the notice bar on an open page follows within 30. If the table cannot be read the last good values stay, and before that the server's own. The dashboard cannot switch on what the server's settings switch off, and money never passes the hard maximum.
**Not obeyed yet**, and the screen says so: web search, memory, both flags. Their code is on `next/chat`. Weights are shown, never changed.
Every change and its history line are written together or not at all. History cannot be changed or removed, not even by the database owner.

## What was run
| Check | Result |
|---|---|
| Backend type check, lint, build, three drift checks | pass (lint: 0 errors) |
| Staff dashboard tests, server | 194 pass |
| Both database files on a throwaway Postgres 16 | 21 pass |
| Chat, saved things and dashboard together | 337 pass, 3 skipped (they need a database) |
| CGM-2.1 | 965 pass, 8 skipped. CGM-1, Lens, web: 322 pass |
| `apps/admin` | 142 tests, type check, lint, build pass |
| `apps/crux` | 436 tests, type check, lint gate, four guards, build pass |
| Slowest number with 50,000 questions and 200,000 events | 0.4 s |
| Real browser, screens at 1280 and 360 px | no error, no sideways scrolling |

**Not tried:** the live sign-in service, its window for a new proof of identity, a real database, real PostHog, admin.comfhutt.com itself.

Behaviour tool, in a real browser with invented replies: before a yes nothing is loaded, stored or sent, and there is no cookie. After a yes, a recording was unpacked and searched: no words of the page, no typed text, no query strings. It does hold fixed labels and link addresses, such as the sign-in link. The chat is an empty box in recordings. Sign-in sent nothing. After a no, nothing more was collected and what was kept was removed; the last seconds before the no may still be sent.

## Decisions taken without the founder
1. **Two tables more than the plan names:** `crux_ask_numbers` (one line of times, cost and topics for each question; no words, no person) because the Chat screen had no source, and `crux_admin_notes` for the interns' notes and tasks.
2. Admins see what the AI costs but cannot change it.
3. Support and owners can look up an account, admins cannot. It shows counts and dates only. The history keeps the account number, never the address.
4. **No chat text anywhere, also not as cleaned samples.** The cleaner in our code says itself that a person must check its work, and the privacy page does not mention staff reading chats. Support reading a chat "with permission" needs a way to give permission first.
5. "Ask for a new grade" writes down a wish. It starts no run.
6. `posthog-js` was added to `scripts/.deps-baseline.json`, the list a guard compares with. The CI files are unchanged, so **CI does not check `apps/admin` yet**.

## Open
- The plan's warning for failed sign-ins is missing: our server does not see them. Thumbs and disputes are not in the database either; the screens say so.
- Backups, AI quota and builds are only named on the Health screen, with where to look.
- Warnings are shown on the dashboard only. Email waits for the founder's yes.
- Daily money is still split over the server copies, as today, until Session 3's shared counter.
- The numbers table has no end date for its lines. Proposed: 13 months.
- All requests of the staff site reach the server from few addresses and share the general limit of 300 in 15 minutes. Enough for a handful of people; raise it if the site says it is busy.

## Joining with `next/chat`
Both branches change `buyer-agent/router.ts` and `routes/cgm21-ask.ts`; keep both sides. Then let `controls.live.web`, `.memory` and `.flags` be asked where web search, memory and the new answers start, and set `wired: true` for them in `controls.ts`. Its other AI costs (web, notes) should be added to `usd` in the numbers.

## Switching on (each step needs the founder's yes)
1. Apply the two database files, in order.
2. Server: `CRUX_ADMIN_ENABLED=1`, `CRUX_ADMIN_SITES=https://admin.comfhutt.com`, `CRUX_ADMIN_OWNERS=<founders' addresses>`, `CRUX_ASK_DAILY_USD_MAX=<hard maximum>`. Without the last one the money can only be lowered.
3. New Vercel project for `apps/admin`: the two Clerk keys of CRUX and `ADMIN_API_URL=<server address>`. Point admin.comfhutt.com at it and allow it in Clerk.
4. First visit by a founder. Then try one change: Clerk must ask who it is. Accounts that only use Google need a way to do that, such as an email code.
5. Notice bar: on by itself since 26 December (`docs/next/LEVEL-SWITCH-REPORT.md`). `NEXT_PUBLIC_CRUX_LIVE=0` on the website switches it off.
6. Behaviour tool: only after `docs/next/LEGAL_NEEDED.md` (website repository) is settled. Then `NEXT_PUBLIC_CRUX_BEHAVIOUR=1`, `NEXT_PUBLIC_POSTHOG_KEY`, and on the server `POSTHOG_PROJECT_ID`, `POSTHOG_READ_KEY`. In PostHog: EU cloud, discard IP addresses, recordings on.

## Going back
Unset `CRUX_ADMIN_ENABLED`: the dashboard is gone and the server uses its own settings. Then revert the commits. The tables can stay; dropping them loses the history, so export it first.

## Look at it locally
Backend: `npx tsx scripts/admin-preview.ts`. Website: `ADMIN_PREVIEW=1 ADMIN_API_URL=http://127.0.0.1:4200 pnpm --filter @comfhutt/admin dev`, then http://localhost:3003. The cookie `preview-role` chooses the role.
