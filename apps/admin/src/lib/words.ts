/** Numbers and dates as the screens show them: Indian grouping, Indian time. */
const n0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export const count = (v: number | null | undefined) => (v === null || v === undefined ? "Not known" : n0.format(v));
export const usd = (v: number | null | undefined) => (v === null || v === undefined ? "Not known" : `$${v.toFixed(2)}`);
export const percent = (part: number, all: number) => {
  if (all <= 0) return "Not known";
  const p = (part / all) * 100;
  // Some is never written as none, nor almost all as all.
  return p > 0 && p < 1 ? "Under 1%" : p > 99 && p < 100 ? "Over 99%" : `${Math.round(p)}%`;
};
/** Growth against the days before, in whole percent. `before` is above 0. */
export const change = (now: number, before: number) => Math.round(((now - before) / before) * 100);
export const seconds = (ms: number | null | undefined) => (ms === null || ms === undefined ? "Not known" : `${(ms / 1000).toFixed(1)} s`);
export const onDay = (v: string) => day.format(new Date(v.length === 10 ? `${v}T12:00:00+05:30` : v));
export const longDay = (v: string) => long.format(new Date(`${v}T12:00:00+05:30`));
export const atTime = (v: string | null | undefined) => (v ? time.format(new Date(v)) : "Never");
/** How long ago, set against the server's own clock when it is given. */
export const ago = (v: string, now?: string) => {
  const s = Math.max(0, Math.round(((now ? Date.parse(now) : Date.now()) - Date.parse(v)) / 1000));
  return s < 60 ? "Just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86_400 ? `${Math.floor(s / 3600)} h ago` : time.format(new Date(v));
};
export const CHAT_LANG: Record<string, string> = { en: "English", gu: "Gujarati", hi: "Hindi" };
export const capital = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).replaceAll("_", " ");
/** The chat's own names for what a question is about, in words for a reader. */
const TOPICS: Record<string, string> = {
  name: "The project itself", grade: "The grade", legal: "Legal record", built: "Construction progress", money: "Money spent", time: "Possession date", builder: "Builder", papers: "Paperwork and filings",
  nearby: "What is nearby", price: "Price", land: "Land", booked: "Homes booked", size: "Home sizes", other: "Something else",
};
export const topicName = (v: string) => TOPICS[v] ?? capital(v);
/** Everyone on staff has the same ending, so lists leave it out. */
export const who = (v: string) => v.replace(/@comfhutt\.com$/, "");
