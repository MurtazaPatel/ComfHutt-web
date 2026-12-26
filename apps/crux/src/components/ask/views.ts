/** The screens inside the chat. Each has its own address, so it can be reloaded or bookmarked. */
export const KEPT_VIEWS = ["saved", "compare", "checklist"] as const;
export type KeptView = (typeof KEPT_VIEWS)[number];
/** These read the account itself, so their pages are private and each has its own page file. */
export const ACCOUNT_VIEWS = ["reports", "settings"] as const;
export type AccountView = (typeof ACCOUNT_VIEWS)[number];
/** For everybody, also without an account. */
export const OPEN_VIEWS = ["usage"] as const;
export type OpenView = (typeof OPEN_VIEWS)[number];
/** `chats` is a saved chat while it is being opened. After that it is the chat itself. */
export type OwnView = KeptView | AccountView | OpenView | "chats";
export type AskView = "chat" | OwnView;

const has = <View extends string>(views: readonly View[], value: string): value is View => (views as readonly string[]).includes(value);
export const isKeptView = (value: string): value is KeptView => has(KEPT_VIEWS, value);
export const isOpenView = (value: string): value is OpenView => has(OPEN_VIEWS, value);
export const isAccountView = (value: string): value is AccountView => has(ACCOUNT_VIEWS, value);

/** One older result: /ask/reports/<id>. The ids are those of the old service. */
export const reportFromPath = (path: string): string | null => path.match(/^\/ask\/reports\/([\w-]{1,64})$/)?.[1] ?? null;

/** One saved chat: /ask/chats/<id>. */
export const chatFromPath = (path: string): string | null => path.match(/^\/ask\/chats\/([0-9a-f-]{36})$/i)?.[1] ?? null;
export const chatPath = (id: string) => `/ask/chats/${id}`;

/** Which screen an address shows, or null if the address is not part of the chat. */
export function viewFromPath(path: string): AskView | null {
  if (path === "/ask" || /^\/p\/[^/]+$/.test(path)) return "chat";
  if (reportFromPath(path)) return "reports";
  if (chatFromPath(path)) return "chats";
  const view = path.match(/^\/ask\/([^/]+)$/)?.[1];
  return view && (isKeptView(view) || isAccountView(view) || isOpenView(view)) ? view : null;
}
