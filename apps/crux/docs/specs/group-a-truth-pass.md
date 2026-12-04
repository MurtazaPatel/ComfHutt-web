# Spec: Group A, the truth pass

**Status:** Approved by Murtaza (founder), 3 Dec 2026. The copy in this spec counts as founder approval for the copy-guard scripts.
**Repos:** `ComfHutt-web` (`apps/crux`) and `comfhutt-backend`.
**Base:** `origin/main` of each repo. Do NOT build on `experiment/crux-ui-polish` or `feat/economics-metering`.
**Source:** `docs/specs/_ui-inventory.md` (the F and C numbers below refer to it).

---

## Why

CRUX sells one thing: an honest check of a property. Right now the website claims things the product doesn't do: High Court and Supreme Court search, Gujarat-wide coverage, and a 5,996-project corpus that no longer exists. Meanwhile the disclosure under every grade says the opposite. That contradiction is the biggest risk to the company's credibility. This pass makes every public claim match what the engine actually does today. It also fixes three broken things: share links, the missing stats endpoint, and Lens.

## Goals

1. Every public sentence matches what the engine does today.
2. Shared grade links open without an account.
3. Every number on the site is either live or gone. No frozen numbers.
4. Lens disappears from the product until it's rebuilt.

## Non-goals (do not touch)

- The grade page layout or redesign. That's Group C, and it will be built on CGM-2.1.
- Backend report, share-card and source-tag fixes (F6, F7, F8). That's Group B.
- Removing the legacy CPSM view (F5), and any other cleanup. That's Group D.
- Grading logic, weights, scoring code, anything in `crux-agents` or `crux-data-miner`.
- The CGM-2.1 integration branch and `cgm21/not-graded`.
- `apps/main` (the ComfHutt marketing site).

## Locked decisions (founder, 3 Dec)

| # | Decision |
|---|---|
| D-A1 | New screens are designed for CGM-2.1 later. This pass ships on `main` as it is today. |
| D-A2 | CRUX is described as **Ahmedabad-first**. Surat, Vadodara and Rajkot are removed from onboarding and example searches until they are crawled. |
| D-A3 | Corpus numbers come live from a real backend endpoint. If the endpoint fails, the numbers are hidden. Old numbers are never shown. |
| D-A4 | Lens is removed from every entry point. No "coming soon". |
| D-A5 | The report page stops showing the generated narrative. *(Done in Group B/C, listed here so nobody re-adds Lens or narrative upsells in this pass.)* |
| D-A6 | Intent (Yield/Appreciation) is dropped for good. Don't build any UI for it. |

---

## Step 0: Preflight (before any code)

1. Fetch both repos. Create `fix/truth-pass` from `origin/main` in `ComfHutt-web` and in `comfhutt-backend`.
2. Delete the untracked `app/preview/shivalik-platinum/` and revert the local `proxy.ts` change that made `/preview(.*)` public. Neither should be merged.
3. Make sure `docs/specs/_ui-inventory.md` and this spec are in `ComfHutt-web/apps/crux/docs/specs/`.
4. **Plan mode first:** read this spec, CLAUDE.md and the inventory, then write the plan, with every file you'll touch per item. Wait for founder approval before writing code.

---

## Items

### A1. Make share links public (F3, F4) · frontend

- Add `/card(.*)` to the public routes in `proxy.ts`. That covers the card page and its `opengraph-image`.
- Remove `/api/webhook(.*)` and `/sso-callback(.*)` from the public list (those routes don't exist).
- **Acceptance:** in a signed-out private window on the Vercel preview, a real `/card/<token>` link loads the card. Its OG image URL returns an image, not a redirect to `/signin`.

### A2. Live stats endpoint (F1, C3) · backend + frontend

**Backend:** add `GET /crux/stats/landing` (public, no auth, cacheable for 1 hour). It returns only values computed live from the same corpus the grading engine reads at runtime:

```json
{
  "projects_count": 3116,
  "districts": [{ "name": "Ahmedabad", "projects_count": 3111 }],
  "builders_count": 0,
  "graded_count": 0,
  "methodology_version": "CGM-1.2",
  "methodology_hash": "bbf46ac7…",
  "measured_at": "2026-12-03T10:00:00Z"
}
```

- `methodology_version` and `methodology_hash` must come from the same source `/crux/disclosure` uses. Don't hardcode them.
- Include a count only if it can be computed live. If `builders_count`, filings or cases can't be computed from the live store, leave them out of the response. Don't estimate.
- `districts` lists only districts with at least one project.

**Frontend:**
- `lib/landing-stats.ts`: delete the `CITED_CORPUS` hardcoded numbers (5,996 / 2,810 / 37,870 / 8,288 / 51% / 38%) and their "measured 18 September" text. Read from the endpoint.
- `ProofStrip.tsx`, `ProblemSection.tsx` and `app/methodology/page.tsx` show only the fields the endpoint returns, each with "as of <measured_at date>".
- The 51% and 38% claims go. Bring them back only if the backend computes them live with the same definition. Otherwise remove the sentences that depend on them, and rewrite those sections so they read cleanly without them.
- If the endpoint fails or times out, hide the stats block (and the version/hash line). Never show "—", a placeholder or old numbers.
- The footer and methodology version/hash read from this endpoint.
- Remove the code comments that say the corpus is "behind a GCP suspension" or in Firestore.
- **Acceptance:** with the backend up, the landing and methodology pages show live counts and CGM-1.2 plus its hash. With the API URL pointed at a dead host, the stats block is absent and the page still looks complete.

### A3. Remove Lens (F2) · frontend

Remove every user-facing entry point:
- The sidebar item (`Sidebar.tsx`)
- The Lens mode in `PromptBox.tsx`
- "Lens Chat" in `PropertyActions.tsx`
- Lens lines in `lib/pricing.ts` (Free plan: "CRUX Lens, the AI assistant")
- The quota or signup wall ("full CRUX Lens access")
- The upsell on `/score/[propertyId]`

`/dashboard/lens` and `/dashboard/lens/[propertyId]` should redirect to `/dashboard`. **Keep** the Lens components and hooks in the repo (Lens will be rebuilt); just make them unreachable.

- **Acceptance:** searching the built `apps/crux` user-facing strings finds no "Lens". Visiting `/dashboard/lens` lands on `/dashboard`. Pricing cards still look balanced after the line is removed.

### A4. Court copy matches the disclosure (C1) · frontend

What CRUX reads for Module L today: **the RERA Appellate Tribunal and IBBI insolvency records** (D2, D77). Change every place listed in C1:

| Where | Change to (approved copy) |
|---|---|
| `SevenChecks.tsx` "What CRUX reads" | Replace "eCourts, Gujarat High Court, Supreme Court, IBBI" with **"RERA Appellate Tribunal, IBBI insolvency records"**. Add one muted line under the list: **"High Court and Supreme Court records are next."** |
| `landing/HowItWorks.tsx` | Remove "five court forums". Use: **"searches the RERA Appellate Tribunal and IBBI insolvency records"**. |
| `HeroSection.tsx`, `app/layout.tsx` meta description, `FooterCTA.tsx` | Replace "the court record" with **"public records"**. |
| `methodology/content.ts` `SOURCE_FAMILIES`, `MODULE_SOURCE.L` | Legal source family = **"RERA Appellate Tribunal and IBBI"**, plus the sentence: **"We do not yet search the Gujarat High Court, the Supreme Court, district courts, NCLT or consumer commissions. These are next."** |
| `lib/grade.ts` `MODULE_BLURB.L` | Must not mention courts CRUX doesn't search. Suggested: **"Disputes and insolvency on record at the RERA Appellate Tribunal and IBBI."** |

Tone rule: state limits plainly and positively ("next"). No apology, and no promised dates.

- **Acceptance:** a search of `apps/crux/src` user-facing strings finds "High Court" and "Supreme Court" only in the "next" sentences above, and none of the other copy implies those courts are searched.

### A5. Ahmedabad-first coverage (C2) · frontend

| Where | Change |
|---|---|
| `app/layout.tsx` meta, `HeroSection.tsx` | Replace "grades every RERA-registered project in Gujarat" with **"grades RERA-registered projects in Ahmedabad, with more of Gujarat coming"**. Keep the brand line "The crux of any property, in minutes" as it is. |
| `app/score/page.tsx` | Replace "Grade any property in Gujarat" with **"Grade any RERA-registered project in Ahmedabad"**. |
| `methodology/content.ts` `DISTRICTS` | Remove the hardcoded five-district list. Render the districts from `/crux/stats/landing` `districts` (A2). |
| `app/onboarding/page.tsx` city options | **Ahmedabad** plus **"Elsewhere in Gujarat"**. Store the chosen value as it is today; the second option tells us demand for the next district. Remove Surat, Vadodara, Rajkot. |
| `dashboard/ExampleSearches.tsx` | Replace the locality examples with 4–6 **real Ahmedabad project names**. Each one must resolve through project search and return a published grade on prod data. Verify each one; never invent one. |

**Investigate and report; don't change grading:** search 2–3 real non-Ahmedabad GujRERA projects (one each from Surat, Vadodara, Rajkot if they can be found) on the preview and write down what happens: graded, error, empty, or hang. Then:
- If it errors, comes back empty or hangs: add an honest empty state, **"CRUX covers Ahmedabad today. More of Gujarat is coming."**, plus nothing else.
- If it grades fine: don't add a message. Just report it in the PR description.

### A6. Evidence wording (C5) · frontend

Evidence refs name a record but carry no URL. Change:
- `FooterCTA.tsx` "Every finding linked to its record" → **"Every finding names the record it came from."**
- `landing/HowItWorks.tsx` "a link to the evidence behind every one" → **"the record behind every one"**
- `lib/pricing.ts` "Evidence links back to the filing or case" → **"Every finding names its filing or case."**

### A7. Cross-checks (C6) · frontend

- `CgmGradeSurface.tsx`: hide the Cross-checks section completely when there are no flags. No empty heading or placeholder.
- `methodology/content.ts` `CHANGELOG`, CGM-1.1 entry: reword so it doesn't claim cross-checking runs. Suggested: **"Built the check that compares a builder's own claims with the record. It is not switched on yet."**

### A8. CGM-1.2 changelog (C7) · frontend

- Add a CGM-1.2 entry to the `methodology/content.ts` `CHANGELOG`, written in plain language from `crux-data-miner/CGM_CURRENT_SPEC.md`.
- **No weights, thresholds, gate logic or internal IDs** (proprietary rule). Describe what changed for the buyer, in 1–3 short lines.
- Flag the entry in the PR description for founder review.

### A9. Unhedged comparison claim (C9) · frontend

- `landing/HowItWorks.tsx`: remove "how it ranks against comparable projects" (cohort comparison isn't active yet). Don't replace it with a hedge; cut the clause and make sure the sentence still reads well.

---

## Copy guards

- `pnpm copy:check` and `pnpm landing:check` protect this text. Update their allowlists or fixtures to the approved copy above, and only that copy.
- If a guard blocks a string not listed in this spec, stop and ask. Don't edit the guard to pass unlisted copy.

## Delivery

- **Two PRs:** `comfhutt-backend` (A2 endpoint) first, then `ComfHutt-web` (everything else). The web PR depends on the backend one being deployed to staging.
- **One commit per item** (`fix(crux): A4 court copy matches disclosure`, and so on).
- **The PR description includes:** a checklist of A1–A9; before/after screenshots of the landing hero, SevenChecks, the methodology sources, pricing, onboarding and the sidebar; and the A5 non-Ahmedabad test results.

## Acceptance (all must pass before merge)

1. `pnpm design:check`, `pnpm copy:check`, `pnpm landing:check`, typecheck, lint and build all pass.
2. Grep of user-facing strings in `apps/crux/src`:
   - no `5,996`, `37,870`, `8,288`, `2,810`, `51%`, `38%`
   - no "every RERA-registered project in Gujarat"
   - no "five court forums"
   - no "Lens"
   - no "Surat", "Vadodara", "Rajkot" (except in the methodology "next" lines if you used them)
3. **Walk the Vercel preview end to end, signed out and signed in:**
   - landing → search → grade → share card
   - open the share card in a signed-out window
   - dashboard → property → actions panel
   - onboarding as a new user
   - methodology page
   Nothing breaks, nothing points to a removed feature, and no layout has a hole where something was removed.
4. Run the backend endpoint against staging. Its counts must match a direct query on the live store (include the query in the PR).
5. `CLAUDE.md` is updated: Lens is unreachable until rebuilt, CRUX is Ahmedabad-first, and stats come from `/crux/stats/landing`.
