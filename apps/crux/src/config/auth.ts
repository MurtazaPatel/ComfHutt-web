/**
 * Sign-in methods offered on /signin, /signup and in the chat's small sign-in window.
 *
 * Google sign-in is ON by default since 2026-12-24: the founder has the Google account back (it was off before, D7).
 * To turn it off quickly, set NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED=false in Vercel and redeploy (NEXT_PUBLIC_ values
 * are inlined at build time). Signing in by email does not depend on it.
 */
export const GOOGLE_SIGN_IN_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED !== "false";
