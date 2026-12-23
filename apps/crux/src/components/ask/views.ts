/** The screens inside the chat. Each has its own address, so it can be reloaded or bookmarked. */
export const KEPT_VIEWS = ["saved", "compare", "checklist"] as const;
export type KeptView = (typeof KEPT_VIEWS)[number];
export type AskView = "chat" | KeptView;

export function isKeptView(value: string): value is KeptView {
  return (KEPT_VIEWS as readonly string[]).includes(value);
}

/** Which screen an address shows, or null if the address is not part of the chat. */
export function viewFromPath(path: string): AskView | null {
  if (path === "/ask" || /^\/p\/[^/]+$/.test(path)) return "chat";
  const view = path.match(/^\/ask\/([^/]+)$/)?.[1];
  return view && isKeptView(view) ? view : null;
}
