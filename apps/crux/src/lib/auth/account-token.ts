/**
 * The session key of one account, for requests to CRUX's own server. The sign-in service leaves itself on the page once
 * it runs (components/auth/AccountService). A key is given only for the account that was asked for, so a page that still
 * holds the previous person in memory never reads or writes as them.
 */
interface Session { status?: string; user?: { id?: string } | null; getToken?: () => Promise<string | null> }

export async function accountToken(accountId: string): Promise<string | null> {
  const service = (globalThis as { Clerk?: { client?: { sessions?: Session[] } } }).Clerk;
  const session = service?.client?.sessions?.find((item) => item.status === "active" && item.user?.id === accountId);
  try {
    return await session?.getToken?.() ?? null;
  } catch {
    return null;
  }
}
