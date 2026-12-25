/**
 * A cheap look at whether this browser may be signed in, without loading the sign-in service.
 *
 * The service leaves a cookie a page can read: the time its sign-in last changed, or 0 when nobody is signed in.
 * It decides what to show and whether the service is worth loading. It is NOT proof of who someone is: only the
 * service gives an account id, and only the server decides what may be opened.
 */
const BASE = "__client_uat";
/** The service's own name for the cookie of this site (next.config.ts). Another site of ours can share the plain name. */
const OWN = process.env.NEXT_PUBLIC_ACCOUNT_COOKIE ?? "";

/** The cookies that count, as one text. It changes whenever someone signs in or out in any tab. Empty: signed out. */
export function accountSignature(cookies: string, own = OWN): string {
  return cookies.split(/;\s*/).flatMap((item) => {
    const at = item.indexOf("=");
    const name = item.slice(0, at);
    const value = item.slice(at + 1).trim();
    // The service reads its own name first and falls back to the plain one, so either can mean "signed in".
    // Without knowing its own name, any of them might be it, and the service then settles it.
    const counts = name === BASE || (own ? name === own : name.startsWith(`${BASE}_`));
    return at > 0 && counts && value !== "" && value !== "0" ? [`${name}=${value}`] : [];
  }).sort().join(";");
}

/** Someone left for Google and comes back to a page of ours before the cookie need be there. In this tab, for ten minutes. */
const LEFT_KEY = "crux-signing-in";
const LEFT_MS = 10 * 60_000;

export function markSigningIn(): void {
  try { sessionStorage.setItem(LEFT_KEY, String(Date.now())); } catch { /* Then only the cookie counts. */ }
}
export function clearSigningIn(): void {
  try { sessionStorage.removeItem(LEFT_KEY); } catch { /* As above. */ }
}
function comingBack(): boolean {
  try {
    const age = Date.now() - Number(sessionStorage.getItem(LEFT_KEY) ?? NaN);
    return age >= 0 && age < LEFT_MS;
  } catch {
    return false;
  }
}

/** "" when nobody is signed in. Anything else means "maybe": the service has the last word. */
export function readAccountSignature(): string {
  return accountSignature(document.cookie) || (comingBack() ? "returning" : "");
}

/** Told at once where the browser can say a cookie changed, and otherwise when someone comes back to the page. */
export function watchAccount(changed: () => void): () => void {
  const store = (globalThis as { cookieStore?: EventTarget }).cookieStore;
  const page = ["pageshow", "focus"] as const;
  store?.addEventListener?.("change", changed);
  document.addEventListener("visibilitychange", changed);
  page.forEach((name) => window.addEventListener(name, changed));
  return () => {
    store?.removeEventListener?.("change", changed);
    document.removeEventListener("visibilitychange", changed);
    page.forEach((name) => window.removeEventListener(name, changed));
  };
}
