/** Numbers and dates as the screens show them: Indian grouping, Indian time. */
const n0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export const count = (v: number | null | undefined) => (v === null || v === undefined ? "Not known" : n0.format(v));
export const usd = (v: number | null | undefined) => (v === null || v === undefined ? "Not known" : `$${v.toFixed(2)}`);
export const percent = (part: number, all: number) => (all > 0 ? `${Math.round((part / all) * 100)}%` : "Not known");
export const seconds = (ms: number | null | undefined) => (ms === null || ms === undefined ? "Not known" : `${(ms / 1000).toFixed(1)} s`);
export const onDay = (v: string) => day.format(new Date(v.length === 10 ? `${v}T12:00:00+05:30` : v));
export const atTime = (v: string | null | undefined) => (v ? time.format(new Date(v)) : "Never");
export const CHAT_LANG: Record<string, string> = { en: "English", gu: "Gujarati", hi: "Hindi" };
export const capital = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).replaceAll("_", " ");
