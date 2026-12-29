/** Numbers and dates as the screens show them: Indian grouping, Indian time. */
const n0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export const count = (v: number | null | undefined) => (v === null || v === undefined ? "Not known" : n0.format(v));
export const usd = (v: number | null | undefined) => (v === null || v === undefined ? "Not known" : `$${v.toFixed(2)}`);
export const percent = (part: number, all: number) => {
  if (all <= 0) return "Not known";
  const p = (part / all) * 100;
  // Some is never written as none, nor almost all as all.
  return p > 0 && p < 1 ? "Under 1%" : p > 99 && p < 100 ? "Over 99%" : `${Math.round(p)}%`;
};
/** Growth against the days before, in words. */
export const against = (now: number, before: number) => { const p = Math.round(((now - before) / before) * 100); return p === 0 ? "The same as" : `${Math.abs(p)}% ${p > 0 ? "more" : "less"} than`; };
export const seconds = (ms: number | null | undefined) => (ms === null || ms === undefined ? "Not known" : `${(ms / 1000).toFixed(1)} s`);
export const onDay = (v: string) => day.format(new Date(v.length === 10 ? `${v}T12:00:00+05:30` : v));
export const atTime = (v: string | null | undefined) => (v ? time.format(new Date(v)) : "Never");
export const CHAT_LANG: Record<string, string> = { en: "English", gu: "Gujarati", hi: "Hindi" };
export const capital = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).replaceAll("_", " ");
