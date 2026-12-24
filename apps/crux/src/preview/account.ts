/** The preview's invented account. A plain cookie on this computer: there is no session and no password. */
export const PREVIEW_COOKIE = "crux_preview_account";

/** "member" has history in the dashboard. "new" has not answered the three first questions yet. */
export type PreviewAccount = "member" | "new";

export function parseAccount(value: string | undefined): { kind: PreviewAccount; id: string } | null {
  const match = /^(member|new)(?:-(\d{1,16}))?$/.exec(value ?? "");
  return match ? { kind: match[1] as PreviewAccount, id: `preview_${match[0]}` } : null;
}

export const PREVIEW_EMAIL = /^[^\s@]+@example\.com$/i;
export const PREVIEW_HINT = "This preview has no real accounts. Use any address ending in @example.com, with any password. Do not type a real one.";
