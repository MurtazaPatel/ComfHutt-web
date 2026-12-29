/**
 * Public pages that do not count their own visit. The home page, the chat and the project pages do it themselves, because only they know which
 * project is open. Private pages (sign-in, Settings, saved things, reports) are never named here. The tag says which page, never what was typed.
 */
const FIXED: Record<string, string> = { "/guides": "guides", "/projects": "projects", "/methodology": "methodology", "/disclaimer": "disclaimer", "/terms": "terms", "/privacy": "privacy", "/contact": "contact" };

/** Null: this page counts itself, or must not be counted. */
export function publicPage(path: string): { tag: string; project_id?: string } | null {
  if (Object.hasOwn(FIXED, path)) return { tag: FIXED[path] };
  const facts = /^\/projects\/(\d{1,10})\/facts$/.exec(path);
  if (facts) return { tag: "facts", project_id: facts[1] };
  // A tag holds 40 signs at most; a longer one would be dropped as a whole.
  const guide = /^\/guides\/([a-z0-9-]+)$/.exec(path);
  return guide ? { tag: `guide ${guide[1].slice(0, 34)}` } : null;
}
