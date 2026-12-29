import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/ask/words/en";
import { askAgent, eventReader, LONGEST_MS, readHigh, readEvent, type AgentEvent } from "./agent";

const ASK = { message: "DEMO question", projectId: "1", thread: "sealed-token", lang: "en" as const };
const line = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const DONE = line("done", { outcome: "answered", thread: "next-token", project_id: "1", notice: null, visitor: "sealed.pass", allowance: { left: 2, per_day: 10, uses: { instant: 1, medium: 1, high: 2 }, resets_at: "2126-12-24T18:30:00.000Z" }, limited: null });
/** A line of the older form: no part, no list, no page from the internet. */
const PLAIN = { section: null, format: "text", web: [], table: null };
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
    expect(url).toBe("/api/cgm21/public/ask?v=2&facts=1");
    expect(init).toMatchObject({ method: "POST", credentials: "omit", cache: "no-store" });
    expect(JSON.parse(String(init?.body))).toEqual({ message: "DEMO question", project_id: "1", thread: "sealed-token", lang: "en" });
    fetchMock.mockResolvedValue(stream([DONE]));
    await ask({ effort: "high", need: "living", mode: "check_claims", quote: { text: "DEMO words", about: { type: "check", check_id: "L" }, projectId: null } });
    expect(JSON.parse(String(fetchMock.mock.calls[1]![1]?.body))).toMatchObject({ effort: "high", need: "living", mode: "check_claims", quote: { text: "DEMO words", about: { type: "check", check_id: "L" }, project_id: null } });
  });

  it("marks a question as ours in a browser our team marked", async () => {
    localStorage.setItem("crux.team", "1");
    fetchMock.mockResolvedValue(stream([DONE]));
    await ask({ effort: "medium" }).finally(() => localStorage.removeItem("crux.team"));
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/cgm21/public/ask?v=2&facts=1&team=1");
  });

  it("reads events split anywhere, even inside a letter or a line ending", async () => {
    const text = `: still here\r\n\r\n${line("status", { text: "Reading the land check…" }).replace(/\n/g, "\r\n")}${line("statement", { kind: "record", label: null, text: "ગુજરાત ₹4,423", project_id: "1", sources: [{ name: "DEMO register", dated: "2026-11-04", url: "https://example.com/a" }] })}${DONE}`;
    const all = bytes(text);
    fetchMock.mockResolvedValue(stream(Array.from(all, (_, index) => all.slice(index, index + 1))));
    const { events, done } = await ask();
    expect(events).toEqual([
      { type: "status", text: "Reading the land check" },
      { type: "statement", statement: { kind: "record", label: null, text: "ગુજરાત ₹4,423", projectId: "1", ...PLAIN, sources: [{ name: "DEMO register", dated: "4 Nov 2026", url: "https://example.com/a" }] } },
    ]);
    expect(done).toEqual({ outcome: "answered", thread: "next-token", projectId: "1", notice: null, visitor: "sealed.pass", allowance: { left: 2, perDay: 10, uses: { instant: 1, medium: 1, high: 2 }, resetsAt: "2126-12-24T18:30:00.000Z" }, visitorUntil: null, high: null, limited: null, level: null, kept: null, unread: false });
  });

  it("reads the pass that comes before a High answer, and the month in the closing event", () => {
    const until = "2126-12-31T18:30:00.000Z", month = { left: 3, per_month: 10, resets_at: until, sign_in: false };
    expect(readEvent("pass", JSON.stringify({ visitor: "m1.x", until }), en)).toEqual({ type: "pass", pass: "m1.x", until });
    for (const bad of [{ visitor: "m1.x" }, { visitor: "a b", until }, { visitor: "x".repeat(201), until }]) expect(readEvent("pass", JSON.stringify(bad), en)).toBeNull();
    expect(readHigh(month)).toEqual({ left: 3, perMonth: 10, resetsAt: until, signIn: false });
    expect(readHigh({ ...month, left: null })?.left).toBeNull();
    // Half a count says nothing.
    for (const bad of [null, {}, { ...month, left: undefined }, { ...month, left: -1 }, { ...month, per_month: "10" }, { ...month, resets_at: "soon" }]) expect(readHigh(bad)).toBeNull();
  });

  it("waits longer than the service takes for its longest answer, and less than the 240 s of the front", () => {
    expect(LONGEST_MS).toBeGreaterThan(225_000);
    expect(LONGEST_MS).toBeLessThan(240_000);
  });

  it("reads facts from the records, each marked, and leaves out one it cannot read", () => {
    const fact = { kind: "record", label: null, text: "DEMO grade", project_id: "1", sources: [], early: true };
    expect(readEvent("facts", JSON.stringify({ items: [fact, { kind: "record" }, "x"] }), en)).toEqual({ type: "facts", items: [{ kind: "record", label: null, text: "DEMO grade", projectId: "1", ...PLAIN, sources: [], early: true }] });
    expect(readEvent("facts", JSON.stringify({ items: "x" }), en)).toBeNull();
  });

  it("keeps nothing unsafe: no script links, no reversed text, no unknown event", () => {
    const good = { kind: "record", label: null, text: "a\u202Eb\u0000c", project_id: "../x", sources: [{ name: "DEMO", dated: null, url: "javascript:alert(1)" }] };
    expect(readEvent("statement", JSON.stringify(good), en)).toEqual({ type: "statement", statement: { kind: "record", label: null, text: "abc", projectId: null, ...PLAIN, sources: [{ name: "DEMO", dated: "", url: null }] } });
    // A kind, a part or a form this page does not know: the words are shown, as plain text.
    expect(readEvent("statement", JSON.stringify({ ...good, kind: "html", section: "constructor", format: "h1" }), en)).toMatchObject({ statement: { kind: "talk", text: "abc", section: null, format: "text" } });
    expect(readEvent("claim", JSON.stringify({ said: "DEMO", result: "constructor" }), en)).toBeNull();
    expect(readEvent("claim", JSON.stringify({ said: "DEMO", result: "matches", filed: null }), en)).toBeNull();
    expect(readEvent("surprise", "{}", en)).toBeNull();
    expect(readEvent("status", "not json", en)).toBeNull();
  });

  it("reads the parts of a longer answer, and a page from the internet only over https and by its own address", () => {
    const read = (data: object) => readEvent("statement", JSON.stringify({ kind: "view", label: null, text: "DEMO", project_id: null, sources: [], ...data }), en);
    expect(read({ section: "expert", format: "bullet" })).toMatchObject({ statement: { kind: "view", section: "expert", format: "bullet" } });
    const page = { type: "web", title: "DEMO page", url: "https://www.example.com/a", site: "gujrera.gujarat.gov.in", seen_at: "2026-12-25T06:30:00.000Z" };
    expect(read({ kind: "web", section: "record", sources: [page, { ...page, url: "http://example.com" }, { ...page, url: "javascript:alert(1)" }, { ...page, url: "https://bank.example@evil.example/" }] })).toMatchObject({
      statement: { kind: "web", section: "web", sources: [], web: [{ title: "DEMO page", url: "https://www.example.com/a", site: "example.com", seenAt: "25 Dec 2026" }] },
    });
  });

  it("takes a table whole or not at all", async () => {
    const good = { section: "compare", columns: ["Check", "DEMO A", "DEMO B"], rows: [["Units", 120, "2026-11-04"], ["Parking", "", "Yes"]], sources: [] };
    expect(readEvent("table", JSON.stringify(good), en)).toMatchObject({ type: "statement", statement: { section: "compare", table: { columns: good.columns, rows: [["Units", "120", "4 Nov 2026"], ["Parking", "", "Yes"]] } } });
    for (const over of [{ columns: ["Check"] }, { rows: [] }, { rows: [["Units", "1"]] }, { rows: "x" }]) expect(readEvent("table", JSON.stringify({ ...good, ...over }), en)).toBeNull();
    fetchMock.mockResolvedValue(stream([line("table", { ...good, rows: [["Units"]] }), DONE]));
    expect((await ask()).done.unread).toBe(true);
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

describe("the level that answered", () => {
  const level = (value: unknown) => { const event = readEvent("done", JSON.stringify({ outcome: "answered", level: value }), en); return event?.type === "done" ? event.done.level : undefined; };
  it("is read whole, and anything unknown is nothing", () => {
    expect(level({ used: "medium", off: "high" })).toEqual({ used: "medium", off: "high" });
    expect(level({ used: null, off: "turbo" })).toEqual({ used: null, off: null });
    expect([level(undefined), level("medium")]).toEqual([null, null]);
  });
});
