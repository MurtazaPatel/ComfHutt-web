/** On unless the visitor switched it off, in this browser only. The founder decided on 26 December 2026 not to ask; the privacy page says it. */
const KEY = "crux.behaviour.v1", CHANGED = "crux-behaviour";
export type Choice = "yes" | "no";

/** A browser that says "do not track me" has answered already. */
const refuses = () => navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

export function readChoice(): Choice {
  if (refuses()) return "no";
  try { return localStorage.getItem(KEY) === "no" ? "no" : "yes"; } catch { return "no"; }
}
export function setChoice(choice: Choice): void {
  try { localStorage.setItem(KEY, choice); } catch { /* Then it is off anyway. */ }
  window.dispatchEvent(new Event(CHANGED));
}
export function watchChoice(changed: () => void): () => void {
  window.addEventListener(CHANGED, changed);
  window.addEventListener("storage", changed);
  return () => { window.removeEventListener(CHANGED, changed); window.removeEventListener("storage", changed); };
}
