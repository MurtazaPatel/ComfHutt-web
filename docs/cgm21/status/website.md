# WEBSITE status (CRUX-FG1 v1.1)

_Updated 2026-12-07. Source: CRUX_FG1_LAUNCH_SPEC.md v1.1 LOCKED and CGM-2.1 Parts 1–3 / contracts 2.1.4._

## Branch
- `launch/free-grade`, worktree `~/Desktop/ComfHutt-web-fg1`.
- Release commit `ee1264e` pushed to `origin/launch/free-grade`. PR #67: https://github.com/MurtazaPatel/ComfHutt-web/pull/67. Staging handoff sent to the release session; production remains gated.
- D-24 complete: truth-pass fast-forwarded to `main` at `4fe2910`; nested `apps/crux/.git` renamed to `.git.pre-fg1-backup`.
- Public copy treats this as the official Free Grade product launch, not an event-only microsite. D-34 Scorecard sunset is unchanged.
- Founder scope 2026-12-09: **catalog-only** free signed-out Ahmedabad lookup, not on-demand grading of new addresses. Legacy `/score` and `/score/:path*` redirect to `/#search`; no-match copy explicitly does not start a grading request. PR #67 remains unmerged and production off.

## Requirements
| IDs | State |
|:--|:--|
| WB-01 home/search/Surprise/chips/waitlist | built; empty chips hidden; component tests + local API browser run |
| WB-02 grading panel | built; real payload steps only, skip/replay/reduced motion tests |
| WB-03 Lettered/Scorecard/Not graded | built; snapshots and local API browser run |
| WB-04 share/OG | built; WhatsApp/native/copy + payload OG; external unfurl checks pending LAUNCH |
| WB-05 notify | built; consent and API tests |
| WB-06 `/e` | built in `next.config.ts`; production e2e pending LAUNCH |
| WB-07 footer/legal/Pricing | built; current CGM-2.1 Methodology, privacy, Clear Limits, Contact. Pricing: Free ₹0, Detailed CRUX Property Report ₹5,000, Valuer-Reviewed Property Report ₹7,999 (price-section review only); paid tiers Coming soon + notify, no buy action |
| WB-08 events client | built; batched beacon, no IP/user/email/query text |
| WB-09 booth fallback | built; two-failure tests; bundled snapshot currently empty pending PL-03 |
| WB-10 errors/404 | built; friendly branded states |
| WB-11 feedback | built; home + every grade + dashboard shared layout + Contact; bottom sheet and visible home/contact forms |
| WB-12 mobile quality | 360×800 and 1440×900 browser checks; search→animation→grade no reload/no console errors. Physical devices, Lighthouse and production Playwright pending LAUNCH |

## Familiar product surfaces retained
- Sign-in and dashboard were not removed. Navigation shows `Sign in` or `Dashboard` from Clerk auth state.
- Home includes premium CRUX hero, How it works, Seven Checks, visible feedback, Pricing and Contact.

## Tests
- Vitest: **49/49 passing, 13 files** (includes contracts 2.1.4 and catalog-only route compatibility).
- `tsc --noEmit`, ESLint (0 errors; six pre-existing auth warnings), production build: pass.
- `legal:check`, `copy:check`, `landing:check`, `design:check`: pass.
- 5,000-row client search test under 100 ms using prefix postings, not a relaxed budget.
- Local mock API only: Lettered and Scorecard UI. This is not production evidence.
- Catalog browser checks: no-match and not-graded at 360×800 and 1440×900, no horizontal overflow or console errors. Genuine-letter staging verification is blocked: ENGINE reports **0/3,116 letters** (all Partial) on its latest tally; exact blockers forwarded to LAUNCH.

## Incoming bugs
- PIPELINE: the old 2.1.3 fixture contains a `Searching High Court records` step. Current public UI replays payload steps verbatim; ensure production steps describe only searches that actually ran.
- PIPELINE: PL-03 booth snapshot is still needed. Web adapters expect `src/lib/fg1/booth/index.json` and `grades.json`.
- LAUNCH: set `FG1_SITE_LIVE=1` on staging for tests and on production only after Murtaza's [ASK] gate. Production otherwise fails closed to Preview-paused. `NEXT_PUBLIC_API_URL` remains the existing `/api` base. Vercel preview is login-protected; approved bypass still needed. Real staging payload and genuine letters are not available; latest ENGINE tally is 0/3,116 letters.

## Remaining / not claimed
- Real staging API validation, production deploy/e2e, Lighthouse scores, iPhone/Android physical checks, external OG previews and §13.4 gate approval.
- No production flag, deploy, email send or launch-gate approval made by WEBSITE.
