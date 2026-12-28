/**
 * The projects CRUX launches with, by GujRERA project id. The chat home suggests SUGGESTED of them at a time.
 *
 * This is a list of names to try, nothing more. A name is offered only if the live index has that project,
 * and no grade is written here or shown beside it: the result always comes from the stored record.
 */
export const LAUNCH_PROJECTS = [
  { id: "13413", label: "Gharana" },
  { id: "17012", label: "Paradise Exotica" },
  { id: "19180", label: "The Grand Serenity" },
  { id: "19681", label: "Pushkar Laxmi Sky" },
  { id: "20102", label: "Scarlet Springs" },
  { id: "17090", label: "Celestial Living" },
] as const;

/** How many names stand under the box on the chat home: three rows on a phone. With more projects than this, they take turns. */
export const SUGGESTED = 6;

/** The number of the day in India. Everyone sees the same names on one day. */
export const indiaDay = (nowMs: number = Date.now()): number => Math.floor((nowMs + 19_800_000) / 86_400_000);

/**
 * Whose turn it is. The list starts one further on each day, so over as many days as there are projects each one
 * stands first equally often and, when there are more projects than places, is shown equally often. Nothing about the
 * grade counts.
 */
export function inTurn<T>(projects: readonly T[], day: number): T[] {
  if (projects.length === 0) return [];
  const start = day % projects.length;
  return [...projects.slice(start), ...projects.slice(0, start)];
}
