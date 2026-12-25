import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readNotice } from "./notice";

const later = () => new Date(Date.now() + 60_000).toISOString();
const good = () => ({ en: "Down at 11", gu: "૧૧ વાગ્યે બંધ", tone: "problem", until: later() });
const answer = (body: unknown, status = 200) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

describe("readNotice", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test/api"));
  afterEach(() => vi.unstubAllEnvs());

  it("is off without the setting, on with 1", async () => {
    for (const [value, on] of [[undefined, false], ["0", false], ["1", true]] as const) {
      vi.stubEnv("NEXT_PUBLIC_CRUX_LIVE", value);
      vi.resetModules();
      expect((await import("./notice")).LIVE_ENABLED).toBe(on);
    }
  });

  it("gives a good answer, with any other tone as info", async () => {
    const notice = good();
    expect(await readNotice(undefined, answer({ notice }))).toEqual(notice);
    expect(await readNotice(undefined, answer({ notice: { ...notice, tone: "loud" } }))).toEqual({ ...notice, tone: "info" });
  });

  // The server mounts it at /api/crux/live (comfhutt-backend src/app.ts), not under /cgm21/public.
  it("asks the address the server serves", async () => {
    const get = answer({ notice: null });
    await readNotice(undefined, get);
    expect(get.mock.calls[0][0]).toBe("https://api.test/api/crux/live");
  });

  it("sends no credentials and passes the signal on", async () => {
    const get = answer({ notice: null }), { signal } = new AbortController();
    await readNotice(signal, get);
    expect(get.mock.calls[0][1]).toEqual({ signal, credentials: "omit", cache: "no-store" });
  });

  it("gives null for no notice, an expired one or wrong types", async () => {
    const bad = [null, undefined, { ...good(), until: new Date(Date.now() - 1000).toISOString() }, { ...good(), until: "soon" },
      { ...good(), en: 5 }, { ...good(), gu: null }, { ...good(), en: "x".repeat(201) }, { ...good(), until: 9e15 }];
    for (const notice of bad) expect(await readNotice(undefined, answer({ notice })), JSON.stringify(notice)).toBeNull();
  });

  it("gives undefined when there is no usable answer", async () => {
    expect(await readNotice(undefined, answer({ notice: good() }, 500))).toBeUndefined();
    expect(await readNotice(undefined, vi.fn<typeof fetch>().mockRejectedValue(new TypeError("offline")))).toBeUndefined();
    expect(await readNotice(undefined, vi.fn<typeof fetch>().mockResolvedValue(new Response("<html>")))).toBeUndefined();
  });
});
