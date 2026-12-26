import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { live, readLive } from "./live";

const readNotice = async (...a: Parameters<typeof readLive>) => { const said = await readLive(...a); return said && said.notice; };

const later = () => new Date(Date.now() + 60_000).toISOString();
const good = () => ({ en: "Down at 11", gu: "૧૧ વાગ્યે બંધ", tone: "problem", until: later() });
const answer = (body: unknown, status = 200) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

describe("readLive", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test/api"));
  afterEach(() => vi.unstubAllEnvs());

  it("is on without the setting, off with 0", async () => {
    for (const [value, on] of [[undefined, true], ["0", false], ["1", true]] as const) {
      vi.stubEnv("NEXT_PUBLIC_CRUX_LIVE", value);
      vi.resetModules();
      expect((await import("./live")).LIVE_ENABLED).toBe(on);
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

const ON = { instant: true, medium: true, high: true };
describe("the levels and the chat", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test/api"));
  afterEach(() => vi.unstubAllEnvs());
  it("reads them with the notice", async () => {
    expect(await readLive(undefined, answer({ chat: false, efforts: { ...ON, high: false }, web: true, memory: true, notice: null, flags: {} }))).toEqual({ notice: null, chat: false, efforts: { ...ON, high: false } });
  });
  it("switches nothing off that the server did not switch off in so many words", async () => {
    for (const body of [{}, { chat: null, efforts: null }, { chat: 0, efforts: { high: false } }, { efforts: { instant: "no", medium: true, high: false } }, { efforts: [false, false, false] }]) {
      expect(await readLive(undefined, answer(body)), JSON.stringify(body)).toEqual({ notice: null, chat: true, efforts: null });
    }
  });
});

describe("the reading that the whole page shares", () => {
  const server = vi.fn<typeof fetch>();
  const hide = (hidden: boolean) => Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  const says = (high: boolean) => server.mockImplementation(async () => new Response(JSON.stringify({ chat: true, efforts: { ...ON, high }, notice: null })));
  const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  let stop = () => {};
  beforeEach(() => { vi.useFakeTimers(); vi.stubEnv("NEXT_PUBLIC_API_URL", "/api"); vi.stubGlobal("fetch", server); server.mockReset(); live.forget(); hide(false); });
  afterEach(() => { stop(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); live.forget(); hide(false); });

  it("asks at once and then once a minute", async () => {
    says(true);
    stop = live.watch();
    await pass(0);
    expect(server).toHaveBeenCalledTimes(1);
    says(false);
    await pass(59_000);
    expect(live.get().efforts?.high).toBe(true);
    await pass(1_000);
    expect([server.mock.calls.length, live.get().efforts?.high]).toEqual([2, false]);
    await pass(10 * 60_000);
    expect(server).toHaveBeenCalledTimes(12);
  });
  it("asks nothing while hidden, and at once on return", async () => {
    says(true);
    hide(true);
    stop = live.watch();
    await pass(10 * 60_000);
    expect(server).not.toHaveBeenCalled();
    hide(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(server).toHaveBeenCalledTimes(1);
  });
  it("does not ask twice within ten seconds, however often the list is opened", async () => {
    says(true);
    for (let i = 0; i < 20; i++) await live.refresh();
    expect(server).toHaveBeenCalledTimes(1);
    await live.refresh(0);
    expect(server).toHaveBeenCalledTimes(2);
    await pass(10_000);
    await live.refresh();
    expect(server).toHaveBeenCalledTimes(3);
  });
  it("keeps what it knew through a short failure, and offers everything again after five minutes of it", async () => {
    says(false);
    stop = live.watch();
    await pass(0);
    server.mockRejectedValue(new TypeError("offline"));
    await pass(4 * 60_000);
    expect(live.get().efforts?.high).toBe(false);
    await pass(2 * 60_000);
    expect(live.get()).toEqual({ notice: null, chat: true, efforts: null });
  });
  it("asks nothing without an address", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    await live.refresh(0);
    expect(server).not.toHaveBeenCalled();
  });
});
