import { pageChangeStarted } from "@/lib/page-change";

/** Next calls this in the same moment as every move between pages: a link, a push, or Back. */
export function onRouterTransitionStart(url: string): void {
  pageChangeStarted(url);
}
