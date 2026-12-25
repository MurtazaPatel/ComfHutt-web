# Google sign-in: "Your account is not ready yet"

Branch `fix/google-return`, from `main`. Not merged, not deployed. 25 December 2026.

## What was wrong
The page `/signin/google` had one try, in this order: finish the sign-up, open the session, go on. If **anything** in that
line went wrong it said "Your account is not ready yet". It never asked the sign-in service whether the person was in
fact signed in. But the service makes the account **and** signs the person in at the first step. So every later problem
gave a false message to someone who already had an account. That is why "Create an account" then opened it.

## Evidence
The real sign-in library (clerk-js 6.50.6) in a real browser, against a production build of this site. All answers of the
service were invented on this machine; nothing live was touched. Same script, old code and new code:

| What happens after the account is made | Old page | New page |
|---|---|---|
| Nothing goes wrong | goes on | goes on |
| The page is loaded a second time | **"not ready"** | goes on |
| The reply to the last step is lost | **"not ready"** | goes on |
| "Open this session" is refused (429, 404 or 500) | **"not ready"** | goes on |
| The session key is refused (404) | **"not ready"** | goes on |
| Our own server fails one small request the library makes | **waits for ever**; loading again gives "not ready" | goes on |
| The page's refresh fails while the next page loads | "not ready" in 1 of 2 runs (a race) | goes on in 5 of 5 |
| Slow network (1.2 s added to each reply) | goes on | goes on |
| Google cancelled | sign-in page, "did not finish" | the same |
| The service refuses, and nobody is signed in | "not ready" (right) | the same |

**What is not proven:** which of these the founder met. The healthy path works in the old code too, so one of the failures
above did happen, but only the live logs of that day can say which. Both guesses in the plan (second load, session that
fails to open) are real and give exactly the screen that was seen. The fix does not depend on which it was.

## The fix
- `lib/auth/open-session.ts` (new): `askWhoIsSignedIn` asks the service itself, up to three times. `openSession` never
  throws and waits 6 seconds at most, because the next page opens the session by itself.
- `GoogleReturn.tsx`: asks before it says anything is wrong, and goes on to `return_to` if someone is signed in. A request
  that was lost is sent once more. "Not ready" appears only when the service says nobody is signed in. If the service
  cannot be reached the page says that, with "Try again". The first step, which was silent on failure, is now watched, so
  the Back button no longer leaves someone on "Signing you in".
- `SignUpForm.tsx` (email): the same check before any error. A code that was accepted before, with the reply lost, is finished.

## Checks run
Type check, lint gate, copy, legal, design and landing guards, build: pass. Unit tests: 392 of 392, 15 of them new.

## Open
- `SignInForm.tsx` and `ForgotPasswordForm.tsx` open a session in the same fragile way. Left alone to keep this small.
- After going live: one first-time Google sign-in with a new address, on a phone.

## Go back
Revert the one commit. No settings, no data.

## Run the replay again
Needs clerk-js 6 and @clerk/ui 1 unpacked in one folder (`npm pack`), and a throwaway RSA key pair. Never use a real key.
```
export NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_$(printf 'clerk.comfhutt.com$' | base64) CLERK_SECRET_KEY=sk_live_invented
export NEXT_PUBLIC_CRUX_CHAT=1 FG1_SITE_LIVE=1 CLERK_API_URL=http://localhost:4199 JWT_KEY=<private.pem> CLERK_JWT_KEY="$(cat <public.pem>)" CLERK_DIST=<folder>
node docs/next/signin-replay/jwks.js &            # hands the site the throwaway public key
(cd apps/crux && npx next build && npx next start -p 4100) &
node docs/next/signin-replay/replay.js http://localhost:4100 lost,late_reload,touch500
```
