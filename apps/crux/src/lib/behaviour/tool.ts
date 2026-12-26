import type { PostHog } from "posthog-js";
import { BEHAVIOUR_KEY, clean, cleanUrl, mayWatch } from "./rules";

let tool: PostHog | null = null, wanted = false, loading = false;

/** Loads the tool on the first page it may see. On a private page (sign-in, Settings) not even its code is fetched; pageChanged starts it later. */
export async function startWatching(): Promise<void> {
  wanted = true;
  if (loading || (!tool && !mayWatch(window.location.pathname))) return;
  loading = true;
  let posthog: PostHog;
  try { posthog = tool ?? (await import("posthog-js")).default; } finally { loading = false; }
  if (!wanted || (!tool && !mayWatch(window.location.pathname))) return; // Switched off, or gone to a private page, while it was loading.
  if (!tool) {
    posthog.init(BEHAVIOUR_KEY, {
      api_host: "https://eu.i.posthog.com", ui_host: "https://eu.posthog.com",
      // Never a cookie. The random number that tells a returning visitor lies in this browser until they say no.
      persistence: "localStorage", person_profiles: "never", save_referrer: false, save_campaign_params: false,
      capture_pageview: false, capture_pageleave: true, autocapture: true, rageclick: true, capture_heatmaps: true, capture_dead_clicks: false, capture_performance: false, capture_exceptions: false,
      mask_all_text: true, mask_all_element_attributes: true, // Flags off, but not `advanced_disable_flags`: that would also stop the settings call that recordings need.
      advanced_disable_feature_flags: true, advanced_disable_feature_flags_on_first_load: true, disable_surveys: true, disable_product_tours: true, disable_conversations: true, disable_web_experiments: true,
      disable_session_recording: true, // started below, page by page
      enable_recording_console_log: false, // PostHog switches it on for new projects; the technical log could hold words
      session_recording: {
        maskAllInputs: true, maskTextSelector: "*",
        // The chat and every window over a page show as an empty box: their labels, not only their text, can hold a person's words.
        blockSelector: ".ask-shell, dialog, [role='dialog'], [data-private]",
        recordHeaders: false, recordBody: false, maskCapturedNetworkRequestFn: (request) => ({ ...request, name: cleanUrl(request.name ?? "") }),
      },
      before_send: (event) => clean(event),
    });
    tool = posthog;
  } else {
    posthog.set_config({ disable_persistence: false });
    posthog.opt_in_capturing({ captureEventName: false });
  }
  pageChanged(window.location.pathname);
}

export function pageChanged(path: string): void {
  if (!wanted) return;
  if (!mayWatch(path)) return tool?.stopSessionRecording();
  if (!tool) return void startWatching().catch(() => {}); // Blocked or no connection: then nothing is seen.
  tool.capture("$pageview");
  tool.startSessionRecording();
}

/** After a no: nothing more is collected, and what the tool kept in this browser is removed. The last seconds before the no may still be on their way. */
export function stopWatching(): void {
  wanted = false;
  if (tool) {
    tool.stopSessionRecording();
    tool.opt_out_capturing();
    tool.reset(true);
    tool.set_config({ disable_persistence: true }); // or it writes its number again
  }
  try { for (const key of Object.keys(localStorage)) if (/^(?:ph_|__ph_|posthog)/.test(key)) localStorage.removeItem(key); } catch { /* Nothing kept then. */ }
}
