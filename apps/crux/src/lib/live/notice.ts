/** Beside the account pages of the server, not under the public grade API. */
const address = () => `${process.env.NEXT_PUBLIC_API_URL}/crux/live`;

/** The staff's notice bar. Off unless NEXT_PUBLIC_CRUX_LIVE is 1, so a site whose server does not know this address asks nothing. */
export const LIVE_ENABLED = process.env.NEXT_PUBLIC_CRUX_LIVE === "1";
export interface SiteNotice { en: string; gu: string; tone: "info" | "problem"; until: string }

const isText = (v: unknown): v is string => typeof v === "string" && v.length <= 200;

/** The notice that holds now, null when there is none, undefined when the server gave no usable answer (then nothing changes on screen). */
export async function readNotice(signal?: AbortSignal, get: typeof fetch = fetch): Promise<SiteNotice | null | undefined> {
  try {
    const r = await get(address(), { signal, credentials: "omit", cache: "no-store" });
    if (!r.ok) return undefined;
    const { notice } = (await r.json()) as { notice?: SiteNotice | null };
    if (!notice) return null;
    if (!isText(notice.en) || !isText(notice.gu) || !(Date.parse(notice.until) > Date.now())) return null;
    return { en: notice.en, gu: notice.gu, tone: notice.tone === "problem" ? "problem" : "info", until: notice.until };
  } catch {
    return undefined;
  }
}
