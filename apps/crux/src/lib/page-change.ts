type Listener = () => void;
let listener: Listener | null = null;
/** The page on the screen. With Back the address has already changed when a move starts, so it cannot say this. */
let here = "";

/** The one PageChange on the screen listens here. */
export function watchPageChange(next: Listener): () => void {
  listener = next;
  return () => { if (listener === next) listener = null; };
}

export function pageShown(pathname: string): void { here = pathname; }

/** Someone is on their way to another page of ours. A new question mark or # on the same page is not one. */
export function pageChangeStarted(url: string): void {
  if (new URL(url, window.location.href).pathname !== here) listener?.();
}
