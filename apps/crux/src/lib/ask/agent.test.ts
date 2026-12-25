import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/ask/words/en";
import { askAgent, eventReader, readEvent, type AgentEvent } from "./agent";

const ASK = { message: "DEMO question", projectId: "1", thread: "sealed-token", lang: "en" as const };
const line = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const DONE = line("done", { outcome: "answered", thread: "next-token", project_id: "1", notice: null, visitor: "sealed.pass", allowance: { left: 2, per_day: 10, uses: { instant: 1, medium: 1, high: 2 }, resets_at: "2126-12-24T18:30:00.000Z" }, limited: null });
const bytes = (text: string) => new TextEncoder().encode(text);

function stream(parts: (string | Uint8Array)[], end = true): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) controller.enqueue(typeof part === "string" ? bytes(part) : part);
      if (end) controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream; charset=utf-8" } });
}

const fetchMock = vi.fn<typeof fetch>();
const ask = async (over: Partial<Parameters<typeof askAgent>[0]> = {}, signal = new AbortController().signal) => {
  const events: AgentEvent[] = [];
  const done = await askAgent({ ...ASK, ...over }, { signal, onEvent: (event) => events.push(event), words: en });
  return { events, done };
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("asking the answering service", () => {
  it("sends only the question and the sealed token, with no cookies, and never earlier messages", async () => {
    fetchMock.mockResolvedValue(stream([DONE]));
    await ask({ effort: "medium" });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("/api/cgm21/public/ask");
    expect(init).toMatchObject({ method: "POST", credentials: "omit", cache: "no-store" });
    expect(JSON.parse(String(init?.body))).toEqual({ message: "DEMO question", project_id: "1", thread: "sealed-token", lang: "en" });
    fetchMock.mockResolvedValue(stream([DONE]));
    await ask({ effort: "high", need: "living", mode: "check_claims", quote: { text: "DEMO words", about: { type: "check", check_id: "L" }, projectId: null } });
    expect(JSON.parse(String(fetchMock.mock.calls[1]![1]?.body))).toMatchObject({ effort: "high", need: "living", mode: "check_claims", quote: { text: "DEMO words", about: { type: "check", check_id: "L" }, project_id: null } });
  });

  it("reads events split anywhere, even inside a letter or a line ending", async () => {
    const text = `: still here\r\n\r\n${line("status", { text: "Reading the land check…" }).replace(/\n/g, "\r\n")}${line("statement", { kind: "record", label: null, text: "ગુજરાત ₹4,423", project_id: "1", sources: [{ name: "DEMO register", dated: "2026-11-04", url: "https://example.com/a" }] })}${DONE}`;
    const all = bytes(text);
    fetchMock.mockResolvedValue(stream(Array.from(all, (_, index) => all.slice(index, index + 1))));
    const { events, done } = await ask();
    expect(events).toEqual([
      { type: "status", text: "Reading the land check" },
      { type: "statement", statement: { kind: "record", label: null, text: "ગુજરાત ₹4,423", projectId: "1", sources: [{ name: "DEMO register", dated: "4 Nov 2026", url: "https://example.com/a" }] } },
    ]);
    expect(done).toEqual({ outcome: "answered", thread: "next-token", projectId: "1", notice: null, visitor: "sealed.pass", allowance: { left: 2, perDay: 10, uses: { instant: 1, medium: 1, high: 2 }, resetsAt: "2126-12-24T18:30:00.000Z" }, limited: null, kept: null, unread: false });
  });

  it("keeps nothing unsafe: no script links, no reversed text, no unknown event", () => {
    const good = { kind: "record", label: null, text: "a\u202Eb\u0000c", project_id: "../x", sources: [{ name: "DEMO", dated: null, url: "javascript:alert(1)" }] };
    expect(readEvent("statement", JSON.stringify(good), en)).toEqual({ type: "statement", statement: { kind: "record", label: null, text: "abc", projectId: null, sources: [{ name: "DEMO", dated: "", url: null }] } });
    expect(readEvent("statement", JSON.stringify({ ...good, kind: "html" }), en)).toBeNull();
    expect(readEvent("claim", JSON.stringify({ said: "DEMO", result: "constructor" }), en)).toBeNull();
    expect(readEvent("claim", JSON.stringify({ said: "DEMO", result: "matches", filed: null }), en)).toBeNull();
    expect(readEvent("surprise", "{}", en)).toBeNull();
    expect(readEvent("status", "not json", en)).toBeNull();
  });

  it("reads the count of today whole or not at all, and what each next question takes", () => {
    const done = (over: object) => readEvent("done", JSON.stringify({ outcome: "answered", thread: null, project_id: null, notice: null, ...over }), en);
    const whole = { left: 0, per_day: 10, uses: { instant: 1, medium: 1, high: 2 }, resets_at: "2126-12-24T18:30:00.000Z" };
    expect(done({ allowance: whole, limited: "everyone", visitor: null })).toMatchObject({ done: { allowance: { left: 0, perDay: 10 }, limited: "everyone", visitor: null } });
    for (const allowance of [{ left: 2 }, { ...whole, left: -1 }, { ...whole, uses: {} }, { ...whole, resets_at: "soon" }, "x"]) expect(done({ allowance })).toMatchObject({ done: { allowance: null } });
    expect(done({ limited: "someone", visitor: "with a space" })).toMatchObject({ done: { limited: null, visitor: null } });
    expect(readEvent("follow_ups", JSON.stringify({ items: ["DEMO a?", "", "DEMO b?"], uses_question: [0, 1, 2] }), en)).toEqual({ type: "follow_ups", items: [{ text: "DEMO a?", uses: 0 }, { text: "DEMO b?", uses: 2 }] });
    expect(readEvent("follow_ups", JSON.stringify({ items: ["DEMO a?"] }), en)).toEqual({ type: "follow_ups", items: [{ text: "DEMO a?", uses: 0 }] });
  });

  it.each([
    [404, {}, "off"], [400, {}, "refused"], [500, {}, "busy"], [503, { error: { code: "busy" } }, "busy"],
    [429, { error: { code: "daily_limit" } }, "daily"], [429, { error: { code: "rate_limited" } }, "limited"], [429, null, "limited"],
  ])("names a %s reply for what it is", async (status, body, kind) => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status, headers: { "retry-after": "90" } }));
    await expect(ask()).rejects.toMatchObject({ kind });
  });

  it("reports a cut-off answer as cut off and hands over what had arrived", async () => {
    const events: AgentEvent[] = [];
    fetchMock.mockResolvedValue(stream([line("status", { text: "DEMO step" })]));
    await expect(askAgent(ASK, { signal: new AbortController().signal, onEvent: (event) => events.push(event), words: en })).rejects.toMatchObject({ kind: "dropped" });
    expect(events).toHaveLength(1);
    fetchMock.mockRejectedValue(new TypeError("offline"));
    await expect(ask()).rejects.toMatchObject({ kind: "network" });
  });

  it("gives up on a silent line, and stops at once when told to", async () => {
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    fetchMock.mockImplementation((_url, init) => new Promise((_resolve, reject) => {
      signals.push(init!.signal!);
      init!.signal!.addEventListener("abort", () => reject(new DOMException("x", "AbortError")));
    }));
    const slow = expect(ask()).rejects.toMatchObject({ kind: "slow" });
    await vi.advanceTimersByTimeAsync(46_000);
    await slow;
    const stop = new AbortController();
    const stopped = expect(ask({}, stop.signal)).rejects.toMatchObject({ name: "AbortError" });
    stop.abort();
    await stopped;
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it("shows what it can read, says something was missing, and always hears the end", async () => {
    const good = { kind: "record", label: null, text: "DEMO", project_id: null, sources: [] };
    fetchMock.mockResolvedValue(stream([line("statement", good), line("statement", { kind: "odd" }), line("new_kind", { a: 1 }), ...Array.from({ length: 200 }, (_, index) => line("status", { text: `DEMO ${index}` })), DONE]));
    const { events, done } = await ask();
    expect(events[0]).toMatchObject({ type: "statement", statement: { text: "DEMO", sources: [] } });
    expect(done).toMatchObject({ outcome: "answered", unread: true });
    fetchMock.mockResolvedValue(stream([line("new_kind", { a: 1 }), DONE]));
    expect((await ask()).done.unread).toBe(false);
  });

  it("ignores anything after the end of the answer", () => {
    const seen: string[] = [];
    eventReader((name) => seen.push(name))("event: a\ndata: 1\n\ndata: 2\n\n: note\n\nevent: b\n\n");
    expect(seen).toEqual(["a", "message"]);
  });
});
