import { gradeHref } from "@/config/ask";

/**
 * Where to send someone after they sign in.
 *
 * The value arrives in the address bar, so anyone can write it. Only a path on this site is accepted:
 * anything that a browser could read as another site falls back to the usual page.
 */
export const RETURN_PARAM = "return_to";
/** The chat, where everything someone kept is. The old dashboard while the chat switch is off. */
export const DEFAULT_RETURN = gradeHref("/dashboard");
/** The page Google sends people back to. */
export const GOOGLE_RETURN = "/signin/google";

const MAX_LENGTH = 300;
/** Returning to one of these would loop. */
const AUTH_PAGE = /^\/(?:signin|signup|forgot-password)(?:\/|$)/;
const BASE = "https://crux.invalid";

/** The safe path, or null when there is none. */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || value.length > MAX_LENGTH) return null;
  // Browsers drop control characters and read a backslash as a slash, so neither may appear at all.
  if (!value.startsWith("/") || /[\\\u0000-\u0020\u007f]/.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) return null;
  // "/.//other.site" only becomes "//other.site" once the dots are resolved.
  if (url.pathname.startsWith("//") || AUTH_PAGE.test(url.pathname)) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Read the return path out of a query string such as window.location.search. */
export function returnPathFrom(search: string): string | null {
  return safeReturnPath(new URLSearchParams(search).get(RETURN_PARAM));
}

/** Add a return path to an auth link. An unsafe path is left off. */
export function withReturn(authPage: "/signin" | "/signup" | "/forgot-password" | typeof GOOGLE_RETURN, path: string | null): string {
  const safe = safeReturnPath(path);
  return safe ? `${authPage}?${RETURN_PARAM}=${encodeURIComponent(safe)}` : authPage;
}

/** "start" goes on to Google as soon as the page is ready. "stopped" says that Google did not finish. */
export const GOOGLE_PARAM = "google";
export function withGoogle(authPage: "/signin" | "/signup", path: string | null, what: "start" | "stopped"): string {
  const link = withReturn(authPage, path);
  return `${link}${link.includes("?") ? "&" : "?"}${GOOGLE_PARAM}=${what}`;
}
