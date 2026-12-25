/** The visitor's yes or no, in this browser only. No answer is no. */
const KEY = "crux.behaviour.v1", CHANGED = "crux-behaviour";
export type Choice = "yes" | "no" | null;

/** A browser that says "do not track me" has answered already, and is not asked. */
const refuses = () => navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

export function readChoice(): Choice {
  if (refuses()) return "no";
  try { const kept = localStorage.getItem(KEY); return kept === "yes" || kept === "no" ? kept : null; } catch { return "no"; }
}
/** null: ask again. */
export function setChoice(choice: Choice): void {
  try { if (choice) localStorage.setItem(KEY, choice); else localStorage.removeItem(KEY); } catch { /* Then it stays no. */ }
  window.dispatchEvent(new Event(CHANGED));
}
export function watchChoice(changed: () => void): () => void {
  window.addEventListener(CHANGED, changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener(CHANGED, changed); window.removeEventListener("storage", changed); };
}
