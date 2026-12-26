import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const posthog = vi.hoisted(() => ({
  init: vi.fn(), capture: vi.fn(), startSessionRecording: vi.fn(), stopSessionRecording: vi.fn(), reset: vi.fn(), set_config: vi.fn(), opt_in_capturing: vi.fn(), opt_out_capturing: vi.fn(),
}));
vi.mock("posthog-js", () => ({ default: posthog }));

let tool: typeof import("./tool");
const go = (path: string) => window.history.pushState({}, "", path);

describe("the behaviour tool", () => {
  beforeEach(async () => {
    Object.values(posthog).forEach((f) => f.mockReset());
    localStorage.clear();
    go("/");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.resetModules();
    tool = await import("./tool");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("starts with the strictest settings", async () => {
    await tool.startWatching();
    expect(posthog.init).toHaveBeenCalledTimes(1);
    const [key, options] = posthog.init.mock.calls[0];
    expect(key).toBe("phc_test");
    expect(options).toMatchObject({
      api_host: "https://eu.i.posthog.com", ui_host: "https://eu.posthog.com", persistence: "localStorage", person_profiles: "never",
      mask_all_text: true, mask_all_element_attributes: true, disable_session_recording: true, save_referrer: false, save_campaign_params: false,
      advanced_disable_feature_flags: true, advanced_disable_feature_flags_on_first_load: true, capture_pageview: false, enable_recording_console_log: false, session_recording: { maskAllInputs: true, maskTextSelector: "*", recordHeaders: false, recordBody: false },
    });
    expect(options.advanced_disable_flags).toBeUndefined(); // it would also stop the settings call recordings need
    expect(options.session_recording.blockSelector).toContain(".ask-shell");
    expect(options.before_send({ event: "$identify", properties: {} })).toBeNull();
    expect(options.session_recording.maskCapturedNetworkRequestFn({ name: `${window.location.origin}/ask?q=me` }).name).toBe(`${window.location.origin}/ask`);
    expect(posthog.capture.mock.calls).toEqual([["$pageview"]]);
    expect(posthog.startSessionRecording).toHaveBeenCalledTimes(1);
  });

  it("never starts after a no that came while loading", async () => {
    const loading = tool.startWatching();
    tool.stopWatching();
    await loading;
    expect(posthog.init).not.toHaveBeenCalled();
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it("does not load on a private page, and starts once on the next open one", async () => {
    go("/signin");
    await tool.startWatching();
    tool.pageChanged("/signin");
    expect(posthog.init).not.toHaveBeenCalled();
    go("/");
    tool.pageChanged("/");
    tool.pageChanged("/");
    await vi.waitFor(() => expect(posthog.init).toHaveBeenCalledTimes(1));
    expect(posthog.capture.mock.calls).toEqual([["$pageview"]]);
  });

  it("does not start when the visitor reached a private page while it was loading", async () => {
    const starting = tool.startWatching();
    go("/signin");
    await starting;
    expect(posthog.init).not.toHaveBeenCalled();
  });

  it("stops the recording and sends no pageview on a private page", async () => {
    await tool.startWatching();
    posthog.capture.mockClear();
    posthog.startSessionRecording.mockClear();
    tool.pageChanged("/ask/settings");
    expect(posthog.stopSessionRecording).toHaveBeenCalledTimes(1);
    expect(posthog.capture).not.toHaveBeenCalled();
    expect(posthog.startSessionRecording).not.toHaveBeenCalled();
  });

  it("removes only its own keys after a no", async () => {
    await tool.startWatching();
    for (const key of ["ph_phc_test_posthog", "__ph_opt_in_out_phc_test", "posthog_x", "crux.behaviour.v1", "graph_ph"]) localStorage.setItem(key, "1");
    tool.stopWatching();
    expect(Object.keys(localStorage).sort()).toEqual(["crux.behaviour.v1", "graph_ph"]);
    expect(posthog.reset).toHaveBeenCalledWith(true);
    expect(posthog.opt_out_capturing).toHaveBeenCalled();
    // Without this the tool writes its number for this browser again a moment later.
    expect(posthog.set_config).toHaveBeenLastCalledWith({ disable_persistence: true });
  });

  it("opts in again after a no without a second init", async () => {
    await tool.startWatching();
    tool.stopWatching();
    posthog.capture.mockClear();
    tool.pageChanged("/");
    expect(posthog.capture).not.toHaveBeenCalled();
    await tool.startWatching();
    expect(posthog.init).toHaveBeenCalledTimes(1);
    expect(posthog.opt_in_capturing).toHaveBeenCalledWith({ captureEventName: false });
    expect(posthog.capture.mock.calls).toEqual([["$pageview"]]);
  });

  it("never names a person anywhere in the source", () => {
    const src = resolve(process.cwd(), "src");
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.[cm]?[jt]sx?$/.test(f) && !/\.test\./.test(f));
    expect(files.length).toBeGreaterThan(50);
    // `t.tools.group(…)` is a screen label, not the tool's call.
    const found = files.filter((f) => /\b(identify|alias|setPersonProperties|setPersonPropertiesForFlags)\s*\(|(?<!\btools)\.group\s*\(/.test(readFileSync(join(src, f), "utf8")));
    expect(found).toEqual([]);
  });
});
