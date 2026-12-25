/**
 * What the outside behaviour tool (PostHog, EU) may ever be told. Everything not named here is left out. Off unless both settings are given,
 * and then nothing is loaded, stored or sent before a visitor says yes. The privacy page must say so first (docs/next/LEGAL_NEEDED.md).
 */
export const BEHAVIOUR_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";
export const BEHAVIOUR_ENABLED = process.env.NEXT_PUBLIC_CRUX_BEHAVIOUR === "1" && BEHAVIOUR_KEY !== "";

/** The only pages that may be looked at. Sign-in, Settings, saved things, saved chats, reports and the old dashboard are not among them. */
const OPEN = [/^\/$/, /^\/ask$/, /^\/p\/\d{1,10}$/, /^\/(?:methodology|disclaimer|terms|privacy|contact)$/];
export const mayWatch = (path: string): boolean => OPEN.some((page) => page.test(path));

/** Our own address without question, hash or anything a person typed; another site by its name only. */
export function cleanUrl(value: string, origin = window.location.origin): string {
  let url: URL;
  try { url = new URL(value, origin); } catch { return ""; }
  if (!/^https?:$/.test(url.protocol)) return "";
  return url.origin !== origin ? url.origin : mayWatch(url.pathname) ? `${origin}${url.pathname}` : `${origin}/other`;
}

/** Names of properties that may leave. The rest of what the tool collects by itself is dropped. */
const KEEP = new Set([
  "token", "distinct_id", "$device_id", "$session_id", "$window_id", "$insert_id", "$time", "$is_identified", "$process_person_profile", "$lib", "$lib_version", "$config_defaults",
  "$device_type", "$browser", "$browser_version", "$os", "$browser_language", "$screen_height", "$screen_width", "$viewport_height", "$viewport_width", "$host", "$pathname", "$current_url", "$referrer", "$referring_domain",
  "$pageview_id", "$prev_pageview_id", "$prev_pageview_pathname", "$prev_pageview_duration", "$prev_pageview_max_scroll_percentage", "$prev_pageview_max_content_percentage",
  "$event_type", "$ce_version", "$elements_chain", "$elements", "$heatmap_data", "$snapshot_data", "$snapshot_bytes", "$snapshot_source",
]);
const URLS = ["$current_url", "$referrer"], PATHS = ["$pathname", "$prev_pageview_pathname"];
const EVENTS = new Set(["$pageview", "$pageleave", "$autocapture", "$rageclick", "$$heatmap", "$snapshot"]);

interface Sent { event: string; properties: Record<string, unknown> }
/** Null: the event is not sent. */
export function clean<T extends Sent>(event: T | null, path = window.location.pathname): T | null {
  if (!event || !EVENTS.has(event.event) || !mayWatch(path)) return null;
  const properties = Object.fromEntries(Object.entries(event.properties).filter(([key]) => KEEP.has(key)));
  for (const key of URLS) if (typeof properties[key] === "string") properties[key] = properties[key] === "$direct" ? "$direct" : cleanUrl(properties[key]);
  for (const key of PATHS) if (typeof properties[key] === "string" && !mayWatch(properties[key])) properties[key] = "/other";
  // Heatmap points are listed under the full address they were made on.
  const points = properties.$heatmap_data;
  if (points && typeof points === "object") properties.$heatmap_data = Object.fromEntries(Object.entries(points).map(([url, list]) => [cleanUrl(url), list]).filter(([url]) => { const at = String(url); return at.startsWith(`${window.location.origin}/`) && !at.endsWith("/other"); }));
  // What the tool would keep about a person goes too: no name, account or first visit.
  return { ...event, properties, $set: undefined, $set_once: undefined };
}
