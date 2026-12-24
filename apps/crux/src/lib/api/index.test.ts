import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@clerk/nextjs", () => ({ useAuth: () => ({ getToken: async () => null }) }));
import { apiFetch } from "./index";

/** A server that takes the request and never answers. */
const silent = () => vi.fn<typeof fetch>((_url, init) => new Promise((_resolve, reject) => {
  init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
}));

describe("time limits on dashboard requests", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("gives up on a read once, in plain words, and does not wait three times", async () => {
    const fetchMock = silent();
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiFetch("/x", { skipAuth: true, limitMs: 20 })).rejects.toMatchObject({ code: "TIMEOUT", message: expect.stringMatching(/try again/) as string });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("warns that a write may have gone through, and never sends it twice", async () => {
    const fetchMock = silent();
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiFetch("/x", { method: "POST", skipAuth: true, limitMs: 20 })).rejects.toMatchObject({ message: expect.stringMatching(/may still have gone through/) as string });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps a caller's own stop as a stop", async () => {
    vi.stubGlobal("fetch", silent());
    const stop = new AbortController();
    const asked = apiFetch("/x", { skipAuth: true, signal: stop.signal });
    stop.abort();
    await expect(asked).rejects.toMatchObject({ name: "AbortError" });
  });
});
