import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, NOT_CONFIRMED, proof, useApi, useChange } from "./api";

type Send = (...a: unknown[]) => Promise<unknown>;
const clerk = vi.hoisted(() => ({ wrap: (f: (...a: unknown[]) => Promise<unknown>) => f }));
vi.mock("@clerk/nextjs", () => ({ useReverification: (f: Send) => clerk.wrap(f) }));

const server = vi.fn();
const answer = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));
beforeEach(() => { server.mockReset(); vi.stubGlobal("fetch", server); clerk.wrap = (f) => f; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("useApi", () => {
  it("loads", async () => {
    server.mockImplementation(() => answer({ n: 1 }));
    const { result } = renderHook(() => useApi("/a"));
    expect(result.current).toMatchObject({ data: null, loading: true });
    await waitFor(() => expect(result.current).toMatchObject({ data: { n: 1 }, error: null, loading: false }));
    expect(server.mock.calls[0][0]).toBe("/api/a");
  });
  it("keeps old data next to an error of the same path", async () => {
    server.mockImplementationOnce(() => answer({ n: 1 })).mockImplementation(() => answer({ error: { message: "Busy." } }, 500));
    const { result } = renderHook(() => useApi("/a"));
    await waitFor(() => expect(result.current.data).toEqual({ n: 1 }));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.error?.message).toBe("Busy."));
    expect(result.current.data).toEqual({ n: 1 });
  });
  it("drops the data of another path when the new path fails", async () => {
    server.mockImplementationOnce(() => answer({ n: 1 })).mockImplementation(() => answer({}, 500));
    const { result, rerender } = renderHook((p: string) => useApi(p), { initialProps: "/a" });
    await waitFor(() => expect(result.current.data).toEqual({ n: 1 }));
    rerender("/b");
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(result.current.data).toBeNull();
  });
  it("never gives the data of another path while the new path is on its way", async () => {
    server.mockImplementationOnce(() => answer({ n: 1 })).mockImplementation(() => new Promise(() => {}));
    const { result, rerender } = renderHook((p: string) => useApi(p), { initialProps: "/a" });
    await waitFor(() => expect(result.current.data).toEqual({ n: 1 }));
    rerender("/b");
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();
  });
  it("says gone for a 404", async () => {
    server.mockImplementation(() => answer({ error: "Not found" }, 404));
    const { result } = renderHook(() => useApi("/a"));
    await waitFor(() => expect(result.current.error?.gone).toBe(true));
  });
  it("does not poll while the page is hidden", async () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    server.mockImplementation(() => answer({}));
    renderHook(() => useApi("/a", 1000));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(server).toHaveBeenCalledTimes(2);
    hidden.mockReturnValue(true);
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(server).toHaveBeenCalledTimes(2);
    hidden.mockReturnValue(false);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(server).toHaveBeenCalledTimes(3);
  });
});

describe("useChange", () => {
  const send = () => renderHook(() => useChange()).result.current("/x", { a: 1 });
  it("gives the answer of a change", async () => {
    server.mockImplementation(() => answer({ ok: true }));
    await expect(send()).resolves.toEqual({ ok: true });
    expect(server.mock.calls[0]).toEqual(["/api/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: '{"a":1}' }]);
  });
  it("carries the server's sentence in ApiError", async () => {
    server.mockImplementation(() => answer({ error: { message: "Someone changed it first." } }, 409));
    const failed = await send().catch((e: unknown) => e);
    expect(failed).toBeInstanceOf(ApiError);
    expect((failed as ApiError).message).toBe("Someone changed it first.");
  });
  it("hands a clerk_error answer raw to the sign-in service, and never takes it for success", async () => {
    const raw = { clerk_error: { type: "forbidden", reason: "reverification-error" } }, seen: unknown[] = [];
    clerk.wrap = (f) => async (...a) => { const r = await f(...a); seen.push(r); return r; };
    server.mockImplementation(() => answer(raw, 403));
    await expect(send()).rejects.toBeInstanceOf(ApiError);
    expect(seen).toEqual([raw]);
  });
  it("does not take a clerk_error with status 200 for success", async () => {
    server.mockImplementation(() => answer({ clerk_error: {} }, 200));
    await expect(send()).rejects.toBeInstanceOf(ApiError);
  });
  it("says nothing was changed when the person does not confirm", async () => {
    clerk.wrap = () => async () => { throw new Error("cancelled"); };
    await expect(send()).rejects.toThrow("You did not confirm that it is you, so nothing was changed.");
  });
  describe("with a proof of identity", () => {
    const HINT = { clerk_error: { type: "forbidden", reason: "reverification-error" } };
    const told: string[] = [];
    let stop = () => {};
    beforeEach(() => { told.length = 0; stop = proof.listen((open) => told.push(open ? "open" : "over")); });
    afterEach(() => stop());
    /** As the sign-in service does it: their window, then the change once more, or an error. */
    const window = (end: Promise<void>) => { clerk.wrap = (f) => async (...a) => { const r = await f(...a); if (!(r as typeof HINT).clerk_error) return r; told.push("window"); await end; return f(...a); }; };
    it("says so before their window opens, and that it is over before the change goes again", async () => {
      window(Promise.resolve());
      server.mockImplementationOnce(() => answer(HINT, 403)).mockImplementation(() => { told.push("sent again"); return answer({ ok: true }); });
      await expect(send()).resolves.toEqual({ ok: true });
      expect(told).toEqual(["over", "open", "window", "over", "sent again", "over"]);
      expect(server).toHaveBeenCalledTimes(2);
    });
    it("says it is over after a cancel, and sends nothing more", async () => {
      window(Promise.reject(new Error("cancelled")));
      server.mockImplementation(() => answer(HINT, 403));
      await expect(send()).rejects.toThrow(NOT_CONFIRMED);
      expect([told.at(-1), server.mock.calls.length]).toEqual(["over", 1]);
    });
    it("never sends a change that was given up, even when the proof comes later", async () => {
      let late = () => {};
      window(new Promise((yes) => { late = yes; }));
      server.mockImplementation(() => answer(HINT, 403));
      const change = send();
      await waitFor(() => expect(told).toContain("window"));
      proof.giveUp();
      await expect(change).rejects.toThrow(NOT_CONFIRMED);
      late();
      await new Promise((r) => setTimeout(r, 5));
      expect(server).toHaveBeenCalledTimes(1);
    });
  });
});
