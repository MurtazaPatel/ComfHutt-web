export interface Counted { day: string; value: number }
/**
 * What the bars of the investor page show: full days only, as today is not over. Up to five weeks each day has a bar; from then on each
 * full week, counted back from yesterday, so that every bar holds seven days. Days before the first full week are left out of the bars.
 */
export function bars(days: Counted[], today: string): { each: "day" | "week"; rows: Counted[] } {
  const full = days.filter((d) => d.day < today);
  if (full.length <= 35) return { each: "day", rows: full };
  const rows: Counted[] = [];
  for (let end = full.length; end >= 7; end -= 7) rows.unshift({ day: full[end - 7].day, value: full.slice(end - 7, end).reduce((s, d) => s + d.value, 0) });
  return { each: "week", rows };
}
