const KEY = "crux.team";

/**
 * True in a browser our own team marked by opening any page with ?team=1. Such a browser is not counted as a visitor, and its questions
 * are marked as ours. ?team=0 takes the mark away. It says nothing about who someone is, and nobody else ever gets it.
 */
export function isTeam(): boolean {
  if (typeof window === "undefined") return false;
  const asked = new URLSearchParams(window.location.search).get("team");
  try {
    if (asked === "1") localStorage.setItem(KEY, "1");
    else if (asked === "0") localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === "1";
  } catch {
    return asked === "1"; // Storage denied: true for this page only.
  }
}
