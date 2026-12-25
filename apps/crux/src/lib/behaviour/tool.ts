import type { PostHog } from "posthog-js";
import { BEHAVIOUR_KEY, clean, cleanUrl, mayWatch } from "./rules";

let tool: PostHog | null = null, wanted = false;

/** Loads the tool on the first yes. Its code is a file of its own, so nobody else downloads it. */
export async function startWatching(): Promise<void> {
  wanted = true;
  const posthog = tool ?? (await import("posthog-js")).default;
  if (!wanted) return; // They said no while it was loading.
  if (!tool) {
    posthog.init(BEHAVIOUR_KEY, {
      api_host: "https://eu.i.posthog.com", ui_host: "https://eu.posthog.com",
      // Never a cookie. The random number that tells a returning visitor lies in this browser until they say no.
      persistence: "localStorage", person_profiles: "never", save_referrer: false, save_campaign_params: false,
      capture_pageview: false, capture_pageleave: true, autocapture: true, rageclick: true, capture_heatmaps: true, capture_dead_clicks: false, capture_performance: false, capture_exceptions: false,
      mask_all_text: true, mask_all_element_attributes: true, advanced_disable_flags: true, disable_surveys: true, disable_product_tours: true, disable_conversations: true, disable_web_experiments: true,
      disable_session_recording: true, // started below, page by page
      session_recording: {
        maskAllInputs: true, maskTextSelector: "*",
        // The chat and every window over a page show as an empty box: their labels, not only their text, can hold a person's words.
        blockSelector: ".ask-shell, dialog, [role='dialog'], [data-private]",
        recordHeaders: false, recordBody: false, maskCapturedNetworkRequestFn: (request) => ({ ...request, name: cleanUrl(request.name ?? "") }),
      },
      before_send: (event) => clean(event),
    });
    tool = posthog;
  } else posthog.opt_in_capturing({ captureEventName: false });
  pageChanged(window.location.pathname);
}

export function pageChanged(path: string): void {
  if (!tool || !wanted) return;
  if (!mayWatch(path)) return tool.stopSessionRecording();
  tool.capture("$pageview");
  tool.startSessionRecording();
}

/** After a no: nothing more is sent, and what the tool kept in this browser is removed. */
export function stopWatching(): void {
  wanted = false;
  if (tool) { tool.stopSessionRecording(); tool.reset(true); tool.opt_out_capturing(); }
  try { for (const key of Object.keys(localStorage)) if (/^(?:ph_|__ph_|posthog)/.test(key)) localStorage.removeItem(key); } catch { /* Nothing kept then. */ }
}
