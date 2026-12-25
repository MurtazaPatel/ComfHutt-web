/**
 * Which pages need an account.
 *
 * Every page file must be covered by exactly one of the two lists, this one or the public one in proxy.ts;
 * routes.test.ts reads the app folder and fails if one is not. An address in neither list has no page, so it
 * gets the not-found page instead of a request to sign in for something that does not exist.
 */
export const PRIVATE_PREFIXES = ["/dashboard", "/onboarding", "/ask/chats", "/ask/reports", "/ask/settings", "/api", "/trpc"] as const;

/**
 * Whether an address must be signed in for. Read cautiously: an address that is written in an unusual way
 * (encoded letters, doubled slashes, capitals) counts as private if it could be read as a private page.
 */
export function isPrivatePath(pathname: string): boolean {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return true;
  }
  // Still encoded after one pass: no page of ours is written like that, so nothing is assumed about it.
  if (/%[0-9a-f]{2}/i.test(path)) return true;
  const parts = path.replace(/\\/g, "/").split("/").filter((part) => part && part !== ".");
  const plain = `/${parts.join("/")}`.toLowerCase();
  return parts.includes("..") || PRIVATE_PREFIXES.some((prefix) => plain.startsWith(prefix));
}
