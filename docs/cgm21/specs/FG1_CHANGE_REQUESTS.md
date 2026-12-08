# FG1 change requests and safe interpretations — WEBSITE

No locked decision is changed here. These entries record choices where v1.1 is silent.

## W-01 — Development fixture fallback
- **What:** while `NEXT_PUBLIC_CGM21_USE_FIXTURES=1`, the web data client reads the bundled 10-project fixture instead of the public API. Production defaults to the real API plus the booth snapshot after two failures.
- **Why:** M2 requires a fixture-complete website before the production API is available.
- **Impact:** development/test only; no fabricated production values.
- **Recommendation:** keep the explicit opt-in and never enable it in production.

## W-02 — Empty email feedback consent
- **What:** feedback consent is required only when an optional email is supplied; feedback without an email needs no consent checkbox.
- **Why:** PL-10 makes both email and consent optional, while D-23 requires consent under every email field.
- **Impact:** anonymous feedback remains low-friction; an email is never stored without affirmative consent.
- **Recommendation:** keep this interpretation.

## W-03 — Scorecard sunset defence in depth
- **What:** the web also hides scorecards after 13 Dec 2026 23:59 IST, although the read API already enforces D-34.
- **Why:** a cached payload must not keep the event-only mode alive past its sunset.
- **Impact:** affected pages become not-graded; no score is altered.
- **Recommendation:** keep until Murtaza makes a new decision.

## W-04 — Public API base URL
- **What:** use the existing `NEXT_PUBLIC_API_URL` (which ends in `/api`) and append `/cgm21/public`; server-side grade reads use the same value.
- **Why:** the spec gives routes but no separate web environment variable.
- **Impact:** no backend or infrastructure change required.
- **Recommendation:** keep; LAUNCH only needs to set the existing API URL correctly.

## W-05 — `FG1_SITE_LIVE` safe default
- **What:** production serves the R3 Preview-paused page unless `FG1_SITE_LIVE=1`; local development defaults to live unless explicitly `0`. The proxy rewrites `/` and `/p/*` before cached content, so the flag is not baked into the static home.
- **Why:** the launch flag is an [ASK] gate and R3 requires a site-wide pause with the waitlist still available.
- **Impact:** LAUNCH must set `FG1_SITE_LIVE=1` on staging for tests and on production only after the founder's gate approval. The flag does not bypass the separate public API flag.
- **Recommendation:** keep this fail-closed production default.
