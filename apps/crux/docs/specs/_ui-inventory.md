# CRUX frontend — UI inventory and drift report

**Written:** 3 December 2026. Read-only audit; no code was changed.
**For:** the founder, and whoever redesigns the signed-in screens next (`UI_REVAMP_STATUS.md` step).

## What was read

| Repo | Ref read | Note |
|---|---|---|
| ComfHutt-web (`apps/crux`) | `origin/main` @ `4251b9c` (PR #65) | The local checkout is `experiment/crux-ui-polish`, **36 commits behind** `origin/main`, and is missing the fact-sheet page, project autocomplete, GradeDisclosure and the async-grade polling. This report uses `origin/main`. |
| comfhutt-backend | `origin/main` @ `962ceb6` (PR #66, 9 Nov) | The local checkout is `feat/economics-metering`, 54 behind. |
| crux-agents | `origin/main` | Since M6 it is only the CGM input-bundle service: `/health`, `/cgm/input-bundle`. `/lens-chat` and `/run-pipeline` answer 410. |
| crux-data-miner | `cgm21/integration` + `CGM_CURRENT_SPEC.md` (CGM-1.2) | Also `docs/cgm21/STATE.md` in the backend worktree for CGM-2.1 status. |

Frontend paths below are relative to `ComfHutt-web/apps/crux/src/`; backend paths to `comfhutt-backend/src/`.
`apps/main` (the ComfHutt marketing site) is out of scope.

**Data access, in one line:** the frontend never talks to Supabase directly. Every live value comes from the
backend API at `NEXT_PUBLIC_API_URL` (default `http://localhost:8080/api`), with a Clerk bearer token (`lib/api/index.ts`).
Signed-in routes are enforced by Clerk middleware in `proxy.ts`. Everything else is hardcoded in the app.

---

## 1–2. Routes, purpose and data sources

### Public (signed out)

| URL | File | Purpose | Data shown → source |
|---|---|---|---|
| `/` | `app/page.tsx` + `components/landing/*` | Landing page | **API:** `GET /crux/stats/landing` (server-side, hourly) for district count and method version/hash. **Does not exist on the backend** (see F1). `POST /crux/property` + `GET /crux/projects/search` from the search box (`components/ChatInput.tsx`). **Hardcoded:** corpus counters `CITED_CORPUS` (`lib/landing-stats.ts`), plans (`lib/pricing.ts`), the 7 modules and blurbs (`lib/grade.ts`), the source list (`SevenChecks.tsx`), the hero grade card (invented, labelled "Illustration only"), legal facts (`config/legal.ts`). |
| `/score` | `app/score/page.tsx` | Anonymous "start grading" page, 3 free grades | `GET /crux/anon/quota` (remaining free grades). Search box as above. Explainers hardcoded (`dashboard/HowItWorks`, `GradeGuide`). |
| `/score/[propertyId]` | `app/score/[propertyId]/page.tsx` | Anonymous grade result | `GET /crux/property/:id` (title, city). `GET /crux/score/:id/stream` (SSE), then a poll of `GET /crux/score/:id` while a job answers 202 (`hooks/usePropertyScore.ts`). 402 → signup wall. `GET /crux/disclosure` (via `CgmGradeSurface` → `GradeDisclosure`). Legacy fallback view uses hardcoded `cpsm_*` weights (F5). |
| `/score/[propertyId]/opengraph-image` | same folder | Link-preview image | `GET /crux/score/:id/peek` + `GET /crux/property/:id` (F7). |
| `/card/[shareToken]` (+ OG image) | `app/card/[shareToken]/*`, `lib/share-card.ts` | Public share card for a grade | `GET /crux/card/share/:token` (server, revalidate 300 s). The page itself checks expiry. |
| `/projects/[entityId]/facts` | `app/projects/[entityId]/facts/page.tsx`, `lib/fact-sheet.ts` | D59 project fact sheet | `GET /crux/fact-sheets/:entityId[?preview=]`. 404 unless `FACT_SHEETS_PUBLIC` is on or a founder preview token is passed. |
| `/methodology` | `app/methodology/page.tsx`, `content.ts` | Published grading method | **Hardcoded** transcription of engine constants (`content.ts`), `lib/grade.ts`, `CITED_CORPUS`. Version and hash from `/crux/stats/landing` (missing, F1). |
| `/disclaimer`, `/terms`, `/privacy` | `app/<name>/page.tsx`, `content/legal/*.ts` | Legal pages | Hardcoded; facts from `config/legal.ts`. |
| `/dispute` | `app/dispute/page.tsx`, `components/legal/DisputeForm.tsx` | Dispute/correction process | Hardcoded. The form opens a `mailto:` to `grievance@comfhutt.com`; it posts nowhere. |
| `/signin`, `/signup`, `/forgot-password` | `app/(auth)/*`, `components/auth/*` | Clerk email-code auth | Clerk. Google button on by default since 2026-12-24, hidden when `NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED=false`. Google leads back through `/signin/google`. |
| `/opengraph-image`, `/robots.txt`, `/sitemap.xml` | `app/*.ts(x)` | SEO | Static. Sitemap lists `/`, `/methodology` and the 4 legal pages. |

### Signed in

| URL | File | Purpose | Data shown → source |
|---|---|---|---|
| (layout) | `app/dashboard/layout.tsx` → `components/dashboard/DashboardShell.tsx`, `Sidebar.tsx` | Shell, nav, onboarding redirect | `GET /crux/auth/me` (`hooks/useCruxUser.ts`; Clerk profile + `crux_users`). Nav items are hardcoded. |
| `/onboarding` | `app/onboarding/page.tsx` | 3 preference questions | `POST /crux/auth/migrate-anon`; `PATCH /crux/auth/onboarding-complete {role, city, budget}` → `crux_users`. Options are hardcoded. |
| `/dashboard` | `app/dashboard/page.tsx` | Home: search, own stats, recent properties, explainers | `/crux/auth/me` (name); `GET /crux/searches/recent` (`QuickStats`, `GradeMix`, `RecentProperties`); `POST /crux/property` + project search (`PromptBox`). Hardcoded: `PlanUsageCard` (from `lib/pricing.ts`), `HowItWorks`, `ModuleGuide`, `GradeGuide`, `ExampleSearches`. |
| `/dashboard/properties` | `app/dashboard/properties/page.tsx` | List of searched properties | `GET /crux/searches/recent` (`crux_searches`). |
| `/dashboard/properties/[id]` | `app/dashboard/properties/[id]/page.tsx` | Full grade page | `GET /crux/property/:id`; score stream/poll as `/score/[id]`; `GET /crux/disclosure`. Actions panel (`PropertyActions.tsx`): `GET /crux/watch/credits`, `POST /crux/watch/:id`, `POST /crux/card/:id?intent=`. Recompute uses the stream with `force=true`. |
| `/dashboard/reports` | `app/dashboard/reports/page.tsx` | Same rows as Properties, linking to reports | `GET /crux/searches/recent`. |
| `/dashboard/reports/[propertyId]` | `app/dashboard/reports/[propertyId]/page.tsx` → `ReportViewer.tsx` | Printable report | Score stream + `GET /crux/report/:id?intent=balanced` (LLM narrative, `crux_reports`; F6). |
| `/dashboard/lens` | `app/dashboard/lens/page.tsx` | Pick a property to chat about | `GET /crux/searches/recent`. |
| `/dashboard/lens/[propertyId]` | `app/dashboard/lens/[propertyId]/page.tsx`, `components/dashboard/lens/*`, `hooks/useLensSession.ts` | Lens chat | `GET /crux/property/:id`; `POST /crux/lens/session`, `POST /crux/lens/:sid/message` (SSE), `GET /crux/lens/:sid/history`. **Session and message always answer 503** (F2). |
| `/dashboard/settings` | `app/dashboard/settings/page.tsx` | Profile, plan, watch credits | `/crux/auth/me`; Clerk `UserButton`. "Delete account" is disabled (no endpoint). |

**Local only, not on `origin/main`:** `app/preview/shivalik-platinum/page.tsx` is untracked and marked temporary. It renders a real prod `crux_scores` row pasted in as a constant. `proxy.ts` is locally modified to make `/preview(.*)` public. Both should be deleted, not merged.

---

## 3. Drift: what is out of date

Severity: **H** = wrong or broken for a user today · **M** = misleading copy or wrong data · **L** = cleanup.

### Endpoints the UI calls that don't exist or don't work

| # | Sev | Finding | Where |
|---|---|---|---|
| F1 | H | **`GET /crux/stats/landing` does not exist** on backend `main`. So the hero district count never renders, the footer method fingerprint never renders, and `/methodology` always shows "—" for version and hash. The backend does serve `methodology_version` and `methodology_hash` on `GET /crux/disclosure`. | `lib/landing-stats.ts`, `app/page.tsx`, `FooterCTA.tsx`, `app/methodology/page.tsx` |
| F2 | H | **Lens is off server-side.** `POST /crux/lens/session` and `/message` always return 503 `LENS_REBUILDING` (`modules/crux/lens/lensStatus.ts`, D28/M10). The UI has no case for that response; the backend message appears as an input-bar error. Lens is still advertised in: the sidebar, PromptBox's Lens mode, "Lens Chat" in PropertyActions, the Free plan ("CRUX Lens, the AI assistant"), the quota wall ("full CRUX Lens access") and the `/score/[id]` upsell. | `hooks/useLensSession.ts`, `Sidebar.tsx`, `PromptBox.tsx`, `PropertyActions.tsx`, `lib/pricing.ts`, `app/score/[propertyId]/page.tsx` |
| F3 | H | **`/card/(.*)` is not in the public-route list**, so Clerk should redirect a share-card recipient with no account to `/signin`, along with its OG image. The page was built to be read without an account. Found by reading the code, not tested live. | `proxy.ts` |
| F4 | L | `proxy.ts` lists `/api/webhook(.*)` and `/sso-callback(.*)` as public, but neither route exists in this app. `LensModuleResult` still types `cast` and `yield` results, and those endpoints return 501. | `proxy.ts`, `hooks/useLensSession.ts` |

### Old field names, legacy shapes, wrong data

| # | Sev | Finding | Where |
|---|---|---|---|
| F5 | M | **Legacy CPSM view still in both grade pages.** When a row has no `module_scores`, the pages show `gradeFromScore()` word grades (Excellent…Risk), hardcoded `cpsm_*` weights of 0.2 each, `ScoreGauge` and `CategoryBreakdown`. In prod, CGM is the only engine (`CGM_V1_ENABLED`); the CPSM path is a rollback rail, and D8 hides older-methodology grades. This is dead code unless someone rolls back. | `app/score/[propertyId]/page.tsx`, `app/dashboard/properties/[id]/page.tsx` |
| F6 | M | **The report narrative ignores the CGM grade.** `GET /crux/report/:id` returns prose under the 5 legacy categories (`legal_title`, `location_quality`, `developer_reliability`, `market_valuation`, `demand_signals`). Its prompt (`modules/crux/agents/report.agent.ts`) is built from `score_composite` and `score_breakdown`, which is all zeros on CGM rows. It never sees `grade` or `module_scores`. The UI prints this prose under a 7-module grade. This is a backend fix. | `ReportViewer.tsx`, `hooks/useCruxReport.ts` |
| F7 | M | **The share card and link previews show no letter grade.** `card_data` (`modules/crux/card/card.service.ts`) has no `grade` and no modules, so the card page and its OG image show `NN/100`, and nothing at all for an NR grade. Separately, `GET /crux/score/:id/peek` selects only `score_composite, intent_profile`. Its `grade` therefore falls back to legacy band words (Excellent…), and `created_at` is never sent, so the `/score/[id]` OG image never shows "graded on". This contradicts the "letter first" rule used everywhere else. This is a backend fix. | `app/card/[shareToken]/*`, `app/score/[propertyId]/opengraph-image.tsx` |
| F8 | M | **"Data Sources" shows `cgm_v1`.** CGM rows store `data_sources_used: ['cgm_v1']`, an internal tag, and both grade pages and the share card print it as a source chip. The real per-module sources are already shown from `module_scores[].evidence_refs`. | grade pages, card page |
| F9 | M | **Recent searches are capped at 10 server-side** (`getRecentSearches(userId, 10)`). Reports and Lens ask for 20. The dashboard stats ("Properties added / graded / average", grade mix) are computed from those 10 rows, so they undercount for anyone with more than 10 searches. | `hooks/useRecentProperties.ts`, `hooks/useDashboardStats.ts`, `routes/searches.routes.ts` |
| F10 | L | The `localStorage.crux_searches` fallback is read but never written anywhere, so it is dead. | `hooks/useRecentProperties.ts` |
| F11 | L | The evidence-source label map lacks `maps:distance` and `maps:geocode`, which the engine emits; they render as raw "distance" and "geocode". | `CgmGradeSurface.tsx` `SOURCE_DOCUMENT` |
| F12 | L | The `CruxScore` type omits the per-module `freshness` and `authority` and the top-level `reads_pending`, which the backend sends. The `final_pending` badge is built but dormant: the backend writes it only with `FINAL_PENDING_ENABLED`, and spec LIM-12 says it is off. | `hooks/usePropertyScore.ts` |
| F13 | L | Settings code comment says "No support address is configured anywhere in this app", but `LEGAL.supportEmail` exists. The disabled "Delete account" gives no route, while the Privacy Policy commits to handling such requests by email. | `app/dashboard/settings/page.tsx` |

### Copy that describes features differently from how the backend works

| # | Sev | Finding | Where |
|---|---|---|---|
| C1 | **H** | **The site claims court coverage that the grade disclosure denies.** The landing page lists "eCourts, Gujarat High Court, Supreme Court, IBBI" under *What CRUX reads*, says agents search "five court forums", and says grades use "the court record" (hero, meta description, footer). `/methodology` names "eCourts, Gujarat High Court, Supreme Court and IBBI" as a source family for L. But the founder-approved disclosure (D77, served by `/crux/disclosure` under every grade) says: *"We do not yet search the Gujarat High Court, the Supreme Court, district courts, NCLT or consumer commissions."* Spec LIM-1 agrees, D2 keeps L at RERA Tribunal + IBBI, and the CGM-2.1 run refused every HC/SC step (CAPTCHA, D57). One site makes both claims. | `SevenChecks.tsx`, `HowItWorks.tsx` (landing), `HeroSection.tsx`, `app/layout.tsx`, `FooterCTA.tsx`, `methodology/content.ts` (`SOURCE_FAMILIES`, `MODULE_SOURCE.L`), `lib/grade.ts` (`MODULE_BLURB.L`) |
| C2 | H | **The coverage area is overstated.** The copy says "grades every RERA-registered project in Gujarat" (meta, hero) and "Grade any property in Gujarat" (`/score`). Methodology names five districts as deep enough to grade from (Ahmedabad, Gandhinagar, Surat, Vadodara, Rajkot). Onboarding and `ExampleSearches` offer Surat, Vadodara and Rajkot (the examples are localities, not projects). The corpus as of 29 Nov is 3,116 projects, 3,111 of them in Ahmedabad, roughly 9.6% of GujRERA ids, and the nightly crawl covers Ahmedabad only. Whether on-demand grading works outside the corpus was not checked. | `app/layout.tsx`, `HeroSection.tsx`, `app/score/page.tsx`, `methodology/content.ts` `DISTRICTS`, `app/onboarding/page.tsx`, `ExampleSearches.tsx` |
| C3 | M | **The corpus counters describe a corpus that no longer exists.** The landing proof strip, the problem section and the methodology page all cite 5,996 projects, 2,810 builders, 37,870 filings, 8,288 cases, 51% and 38%, "measured 18 September 2026". That is the GCP corpus lost on 21 Sep. The code comments still say the corpus is "in the miner's Firestore behind a GCP suspension"; the live store is Azure Postgres. The numbers carry dates but read as current. Needs a founder decision on what to show. | `lib/landing-stats.ts`, `ProofStrip.tsx`, `ProblemSection.tsx`, `app/methodology/page.tsx` |
| C4 | M | **Price: the disclosure promises an input no page has.** The disclosure says "Unless you enter the price you were quoted…", and the backend accepts `price_per_sqft`. No screen collects a price, so P is never assessed (CGM-2.1 run: P assessed 0 of 3,116). The sources also disagree: methodology says P uses "comparable projects in the corpus", while the disclosure says "the rate the builder declared to GujRERA" (spec LIM-11: cohort median and jantri are not supplied). | `methodology/content.ts` `MODULE_SOURCE.P`, `lib/pricing.ts` (Booking Report) |
| C5 | M | **"Every finding linked to its record"** (footer), "a link to the evidence behind every one" (landing HowItWorks) and "Evidence links back to the filing or case" (Free plan) all promise links. Evidence refs carry no URL, and the UI rightly never makes one up; only the cross-check flags carry URLs. | `FooterCTA.tsx`, `landing/HowItWorks.tsx`, `lib/pricing.ts` |
| C6 | M | **Cross-checks.** The methodology changelog (CGM-1.1) says cross-checking a builder's own claims "was added", and the grade page has a Cross-checks section. But the disclosure says "We don't yet compare what the builder advertises", and spec LIM-13 says the check never runs (crux-agents bug), so no flag has ever been published. | `methodology/content.ts` `CHANGELOG`, `CgmGradeSurface.tsx` |
| C7 | M | **The method version is stale.** The methodology changelog stops at CGM-1.1, but the engine is **CGM-1.2** (hash `bbf46ac7…`, spec 29 Oct). Once F1 is fixed the live version will show 1.2 above a changelog without it. | `methodology/content.ts`, `FooterCTA.tsx` comment |
| C8 | M | **Attribution (D56).** "Source: GujRERA public records, as of …" appears only on the CGM grade surface, through the disclosure template, and only if `/crux/disclosure` loads. Even there the date filled in is the grade date (`created_at`), not the data date. It is missing on the share card, OG images, the report page, the legacy view and the landing page. Fact sheets print the stored source line verbatim. No GujRERA logo or emblem was found in `public/`. | `GradeDisclosure.tsx`, `app/card/*`, `ReportViewer.tsx` |
| C9 | L | "How it ranks against comparable projects" (landing HowItWorks) is unhedged, but cohort normalisation is inactive (n = 0, LIM-12). The grade surface itself says so correctly. | `landing/HowItWorks.tsx` |
| C10 | L | Module names differ from the spec: the UI has "Delivery Execution / Developer Trust / Financial Integrity / Price Fairness", the spec has "Delivery risk / Developer track record / Certified financials / Price benchmark". The UI names are deliberate strength-framing, but a valuer reading both sees two vocabularies. Grade band A, "Clean across the checks that matter", is strong while L coverage is capped at 0.45. | `lib/grade.ts` |
| C11 | L | Booking Report features include "Escrow and construction-progress trend"; the escrow trend is never assessed (LIM-5). The tier can't be bought, so this is low priority. | `lib/pricing.ts` |
| C12 | L | **Backend is the stale side:** `GET /crux/billing/plans` still returns the retired Pro ₹199 / annual tiers. The frontend correctly ignores it and uses `lib/pricing.ts`. | `routes/billing.routes.ts` |

### Stale docs inside the frontend

- `UI_REVAMP_STATUS.md` says to run with `NEXT_PUBLIC_USE_MOCKS=true` to fill the signed-in screens with sample data. No such flag or mock layer exists in the code. It also says the backend is down because of the GCP suspension; the backend now runs on Azure.
- `README.md` is the create-next-app boilerplate.
- The `DisputeForm.tsx` TODO describes a future `/api/crux/disputes` endpoint. It does not exist and is not called (the form uses `mailto:`).

### Backend features no page shows yet

| Feature | Backend | Note |
|---|---|---|
| Asking price → Module P | `price_per_sqft` on `/crux/score/:id[/stream]` | No input anywhere (C4). |
| Intent (Yield / Appreciation) and lifecycle | `intent`, `lifecycle` query params | `usePropertyScore.setIntent` exists but nothing calls it; every grade and report is "balanced". |
| Research and verification runs | `POST/GET /crux/research/:id`, `POST/GET /crux/verification/:id` | No UI. |
| Grade history per property | `crux_score_history` (written on every grade) | No read endpoint, no page. |
| Server-side compute trigger | `POST /crux/score/:id/compute` | The UI recomputes through the stream instead. |
| Fact sheets (D59) | `/crux/fact-sheets/:id` | The page exists, but no grade page links to it and it is not in the sitemap (by design until `FACT_SHEETS_PUBLIC`). |
| Score fields | `effective_weights`, `as_of` on `CgmResult` | Not persisted, not shown. `vastu_overlay` is persisted and deliberately not rendered. |
| CGM-2.1 (on `cgm21/integration`, not `main`) | new grade API (`GET /grade/:id`), "not graded yet" state, legal search store, WP-13 grade page + state gallery | A web branch `cgm21/not-graded` (`e9db87e`) exists locally and is unpushed. The redesign of the grade page should plan for this. |
| Intentionally unbuilt | `/crux/dashboard`, `/crux/cast/:id`, `/crux/yield/:id` (all 501), billing checkout | The UI correctly does not call them. |

---

## 4. Shared components and design tokens

### Design system sources

- **`DESIGN.md`** (`apps/crux/`) is the brand guideline. Section 10 covers app screens; section 12 is the pre-ship checklist; section 8 is the 24-size responsive matrix.
- **Tokens:** `app/globals.css` (550 lines), which imports `@comfhutt/design-system/tokens.css` (`packages/design-system`: shadcn base radius and colour aliases).
- **Enforcement:** `node scripts/design-system-guard.mjs apps/crux` (`pnpm design:check`). On `origin/main` it **passes clean** on all 8 rules (no rejected green, no white on emerald, no literal font, no tiny text, no raw hex, no stock Tailwind palette, no `transition-all`, no default shadow).
- **Orphans:** `apps/crux/Open_AI_design/tokens.css` is not imported anywhere. `packages/ui` holds only a `package.json`.

### Colour (`globals.css` `@theme`)

| Group | Tokens |
|---|---|
| Emerald | `--color-crux-green #10B981` (fills only; 2.54:1 on white), `-mid #059669`, `-dark #047857` (green text), `-deeper #065F46`, `-deep #064E3B`, `-darkest #022C22`, `-tint #ECFDF5`, `-bright #34D399` (hover), `--color-crux-mint #6EE7B7` (on ink) |
| Forest ink (dark surface) | `--color-crux-ink #022C22`, `-ink-raised #06392D`, `-ink-line`, `-ink-text #ECFDF5`, `-ink-muted` |
| Paper and text | `bg-primary #FAFAFA`, `bg-secondary #F3F4F6`, `bg-accent #ECFDF5`; `text-primary #09090B`, `-secondary #52525B`, `-muted #6B7280`; `border #E4E4E7`; `line` (survey hairline) |
| State | `danger #DC2626` (+ `-dark`, `-tint`, `-line`), `warning #B45309` |
| Grade bands | Only from `gradeBand()` in `lib/grade.ts`: A green, B blue, C amber, D red, NR grey. |
| shadcn aliases | `--primary #10B981` with `--primary-foreground #022C22`, `--ring`, `--chart-1..5` (emerald ramp), `--sidebar-*` |

### Type

Inter (`font-sans`, default), JetBrains Mono (`font-mono`, for records, codes and labels) and Instrument Serif italic (`.t-voice`, at most once per section or screen), loaded in `app/layout.tsx`.
Role classes: `.t-display`, `.t-h2` (marketing section headings only), `.t-h3`, `.t-lead`, `.t-eyebrow` (mono 11px caps), `.t-voice`, `.t-num` (tabular).
Minimums: body 13px, captions 11px, inputs 16px.

### Spacing, shape, depth, motion

- **Spacing:** Tailwind's 4px scale. Sections use `py-24 md:py-36` (compact: `py-20 md:py-28`). Marketing cards use `p-7 md:p-9`; app cards use 20–24px padding and 44–52px rows. `.crux-container` is 1200px max with a 20/40px gutter.
- **Radius:** `--radius-control 10px`, `--radius-card 14px`, `--radius-panel 20px`; chips and primary buttons are pills.
- **Shadow:** `--shadow-premium-sm/md/lg/glow` (forest-tinted).
- **Motion:** `--ease-crux`; `.anim`, `.anim-rise`, `.anim-stamp`, `.anim-scan`, `.crux-spotlight`; reduced-motion respected.
- **Surfaces and layout classes:** `.surface-card`, `.surface-panel`, `.surface-lift`, `.surface-ink`, `.crux-frame` (+ `--bare`), `.crux-plot`, `.crux-row-tile`, `.crux-chip`, `.btn-crux` (+ `--sm`, `--block`, `--outline`).

The signed-in screens have not been moved onto these classes yet. They still use ad-hoc `bg-white`, `rounded-2xl`, `border-black/5`, `bg-red-50` and inline amber chips, which is expected; that is the next step in `UI_REVAMP_STATUS.md`.

### Shared components

| Area | Components | Used by |
|---|---|---|
| Search entry | `ChatInput.tsx`, `ProjectSuggestionList.tsx`, `dashboard/PromptBox.tsx`, `dashboard/ExampleSearches.tsx` | Landing, `/score`, dashboard home |
| Grade display | `dashboard/CgmGradeSurface.tsx` (grade, cohort line, modules, confidence, legal counts, cross-checks, NR/provisional), `GradeDisclosure.tsx`, legacy `ScoreGauge.tsx` + `CategoryBreakdown.tsx` | Both grade pages (+ `ReportViewer`) |
| Grade actions | `dashboard/PropertyActions.tsx` (Lens, report, share-card modal, watch, recompute) | `/dashboard/properties/[id]` |
| Report | `ReportViewer.tsx`, `ReportSection.tsx`, `RiskFlags.tsx`, `FindingsList.tsx` | `/dashboard/reports/[id]` |
| Dashboard chrome and lists | `DashboardShell.tsx`, `Sidebar.tsx`, `DashboardContentSkeleton.tsx`, `ui/Surface.tsx` (`Surface`, `SurfaceTitle`, `PageHeading`), `ListStates.tsx`, `PropertyCard.tsx`, `RecentProperties.tsx`, `QuickStats.tsx`, `GradeMix.tsx`, `PlanUsageCard.tsx`, `WelcomeHeader.tsx` | Dashboard pages, `/score` |
| Explainers | `dashboard/HowItWorks.tsx`, `ModuleGuide.tsx`, `GradeGuide.tsx` | Dashboard home, `/score` |
| Lens | `dashboard/lens/*` (container, message list, AI/user messages, tool result card, prompt bar, skeleton, avatar, thinking indicator) | `/dashboard/lens/[id]` |
| Landing | `landing/*` (Hero, ProofStrip, Problem, HowItWorks, SevenChecks, Pricing, InvestTeaser, FooterCTA) | `/` |
| Motion and brand | `motion/*` (CountUp, DotMatrix, ScrollProgress, SurveyCrosshair), `orb/*` (ThinkingOrb, used for the grading wait), `brand/ComfHuttMark.tsx` | Landing, grade pages, sidebar |
| Auth and legal | `auth/*` (Clerk forms, `SocialAuth`, on unless `NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED=false`), `legal/LegalDocument.tsx`, `legal/DisputeForm.tsx` | Auth and legal routes |
| shadcn primitives | `ui/button.tsx` (onboarding only). **Unused:** `ui/badge.tsx`, `ui/card.tsx`, `ui/input.tsx` | — |

**Duplication to remove:** `ReportViewer.tsx` keeps its own `MODULE_LABEL` and `MODULE_ORDER` copy instead of importing from `lib/grade.ts`, which its own comment acknowledges.

---

## Suggested order to fix (none of this was done)

1. **F3** (share links behind sign-in), **F1** (point the stats/version fetch at a real endpoint), **F2** (an honest "Lens is being rebuilt" state; drop Lens from the pricing and upsells).
2. **C1 + C2**: make landing and methodology agree with the D77 disclosure and the real coverage. This is a copy change, so it needs founder approval (`pnpm copy:check` and `pnpm landing:check` guard it).
3. Backend: **F6, F7, F8** (report prompt from CGM fields; `grade` + `created_at` on card and peek; real `data_sources_used`).
4. **C3, C4, C7, C8**: founder decisions on corpus numbers, price input, the CGM-1.2 changelog entry and attribution placement.
