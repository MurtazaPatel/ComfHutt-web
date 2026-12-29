import { asideUsage } from "@/lib/ask/usage-in-tests";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { currentPass, reloadAllowance } from "@/lib/ask/allowance";
import { effortChoice } from "@/lib/ask/effort";
import { handOff } from "@/lib/ask/handoff";
import { makeQuote, offerQuote } from "@/lib/ask/quote";
import { needChoice } from "@/lib/ask/starts";
import { live } from "@/lib/live/live";
import { forgetLanguage } from "@/lib/ask/language";
import { gu } from "@/lib/ask/words/gu";
import { resetVisit } from "@/lib/ask/visit";
import { trackEvent } from "@/lib/fg1/analytics";
import AskChat from "./AskChat";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

const base = createMockGradePayload();
const POINTS = [
  { id: "a", check_id: "D" as const, tone: "look_closer" as const, strength: 3 as const, saw: "DEMO pace is behind", why: "DEMO why", ask_crux: "DEMO question?", ask_builder: "DEMO for the builder?", suits: ["living" as const] },
  { id: "b", check_id: "P" as const, tone: "reassuring" as const, strength: 1 as const, saw: "DEMO price is close", why: "DEMO why", ask_crux: "DEMO price?", ask_builder: null, suits: ["investing" as const] },
];
const PAYLOAD = { ...base, project: { ...base.project, project_id: "1", name: "DEMO Heights" }, starting_points: POINTS };
const initial = { projectId: "1", result: { kind: "graded" as const, payload: PAYLOAD } };

/** One request to the answering service, written to by hand. */
interface Line { body: Record<string, unknown>; signal: AbortSignal; send: (name: string, data: unknown) => Promise<void>; end: () => Promise<void> }
let lines: Line[] = [];
let answer: Response | null = null;
/** The project in the index. */
let listedId = "1";
/** What the staff switched. Null: the address does not answer. */
let switched: { chat: boolean; efforts: Record<string, boolean> } | null = null;
const record = (text: string) => ({ kind: "record", label: "Delivery", text, project_id: "1", sources: [{ name: "DEMO register", dated: "2026-11-04", url: null }] });
const DONE = { outcome: "answered", thread: "t1", project_id: "1", notice: null };

const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
  if (String(url) === "/api/crux/live") return switched ? new Response(JSON.stringify({ ...switched, notice: null })) : new Response("", { status: 503 });
  if (answer) return answer.clone();
  let writer!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({ start: (controller) => { writer = controller; } });
  const signal = init!.signal!;
  signal.addEventListener("abort", () => { try { writer.error(new DOMException("stopped", "AbortError")); } catch { /* already over */ } });
  lines.push({
    body: JSON.parse(String(init!.body)) as Record<string, unknown>, signal,
    send: (name, data) => act(async () => { writer.enqueue(new TextEncoder().encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`)); await new Promise((resolve) => setTimeout(resolve, 0)); }),
    end: () => act(async () => { try { writer.close(); } catch { /* already over */ } await new Promise((resolve) => setTimeout(resolve, 0)); }),
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream" } });
});

const box = () => screen.getByRole("textbox", { name: /Ask/ });
const say = (text: string) => userEvent.type(box(), `${text}{Enter}`);
const line = async (index: number): Promise<Line> => { await waitFor(() => expect(lines[index]).toBeDefined()); return lines[index]!; };
const open = () => render(<AskChat typedQuestions initial={initial} />);

beforeEach(() => {
  vi.mocked(trackEvent).mockClear();
  lines = [];
  answer = null;
  listedId = "1";
  switched = null;
  live.forget();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", asideUsage(fetchMock));
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  provider = createFg1DataProvider({
    fixtureMode: false,
    api: {
      getIndex: async () => createMockPublicIndex([createMockIndexRow({ id: listedId, n: "DEMO Heights", t: [] })]),
      getGrade: async () => createMockGradeResponse(PAYLOAD),
      getStats: async () => { throw new Error("unused"); },
      getCityCounts: async () => [],
    },
  });
  window.sessionStorage.clear();
  window.localStorage.clear();
  reloadAllowance();
  resetVisit();
  needChoice.forget();
  effortChoice.forget();
  window.history.replaceState({}, "", "/p/1");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("a typed question", () => {
  it("shows each line as it arrives, marks general words, and passes the sealed token on", async () => {
    open();
    await say("Is the work late?");
    const first = await line(0);
    expect(first.body).toEqual({ message: "Is the work late?", project_id: "1", thread: null, lang: "en" });
    await first.send("status", { text: "Reading the delivery check…" });
    expect(screen.getAllByText("Reading the delivery check").length).toBeGreaterThan(0);
    await first.send("statement", record("DEMO work is at 40 percent."));
    // On the page before the answer has finished: nothing is held back for a movement.
    expect(screen.getByText((_text, node) => node?.tagName === "P" && node.textContent?.startsWith("Delivery: DEMO work is at 40 percent.") === true)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stop" })).toBeInTheDocument();
    await first.send("statement", { kind: "general", label: null, text: "DEMO meaning of a word.", project_id: null, sources: [] });
    expect(screen.getByText("General information, not from CRUX records")).toBeInTheDocument();
    await first.send("follow_ups", { items: ["DEMO next?"] });
    await first.send("done", DONE);
    expect(await screen.findByRole("button", { name: /Looked at 1 record/ })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole("list", { name: "Ask next" })).getByRole("button", { name: "DEMO next?" }));
    expect((await line(1)).body).toMatchObject({ message: "DEMO next?", thread: "t1" });
  });

  it("sets a long answer out in parts while it is being written, each line with what it rests on", async () => {
    open();
    await say("Is the work late?");
    const first = await line(0);
    const plain = { kind: "view", label: null, project_id: null, sources: [] };
    await first.send("statement", { ...record("DEMO first line."), section: "answer", format: "text" });
    await first.send("statement", { ...record("DEMO pace."), section: "record", format: "bullet" });
    await first.send("statement", { ...record("DEMO land."), section: "record", format: "bullet" });
    const part = screen.getByRole("heading", { name: "What the record shows" });
    expect(within(part.parentElement!).getAllByRole("listitem")).toHaveLength(2);
    await first.send("statement", { ...plain, text: "DEMO reading.", section: "record" });
    expect(screen.getByText("(CRUX’s reading)")).toBeInTheDocument();
    await first.send("table", { section: "compare", columns: ["Check", "DEMO Heights", "DEMO Park"], rows: [["Units", "120", ""]], sources: [{ name: "DEMO register", dated: "2026-11-04", url: null }] });
    const table = within(screen.getByRole("region", { name: "Side by side" })).getByRole("table");
    expect(within(table).getByRole("rowheader", { name: "Units" })).toBeInTheDocument();
    expect(within(table).getByRole("cell", { name: "Not given" })).toBeInTheDocument();
    await first.send("statement", { ...plain, text: "DEMO ask this.", section: "ask_builder", format: "step" });
    await first.send("statement", { ...plain, kind: "web", text: "DEMO news.", section: "web", format: "bullet", sources: [{ type: "web", title: "DEMO page", url: "https://www.example.com/a", site: "example.com", seen_at: "2026-12-25" }, { type: "web", title: "DEMO bad", url: "javascript:alert(1)" }] });
    const link = screen.getByRole("link", { name: /example\.com: DEMO page\. Seen on 25 Dec 2026/ });
    expect(link).toHaveAttribute("href", "https://www.example.com/a");
    expect(link.getAttribute("rel")).toMatch(/noopener.*nofollow/);
    expect(screen.queryByText(/DEMO bad/)).toBeNull();
    expect(screen.getByRole("heading", { name: "From the internet, not part of the CRUX grade" })).toBeInTheDocument();
    await first.send("done", DONE);
    expect(screen.getByText(/Lines without a number are general information/)).toBeInTheDocument();
  });

  it("answers a question typed on the landing page, even when React mounts the page twice", async () => {
    window.history.replaceState({}, "", "/ask");
    handOff({ text: "What is DEMO FSI?", top: 100 });
    render(<StrictMode><AskChat typedQuestions /></StrictMode>);
    const first = await line(0);
    expect(first.body).toMatchObject({ message: "What is DEMO FSI?" });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
    expect(first.signal.aborted).toBe(false);
    expect(lines).toHaveLength(1);
    await first.send("statement", { kind: "general", label: null, text: "DEMO meaning.", project_id: null, sources: [] });
    await first.send("done", { ...DONE, project_id: null });
    expect(document.body).toHaveTextContent("DEMO meaning.");
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("ends the work on the server when the page is really left", async () => {
    const view = open();
    await say("Is the work late?");
    const first = await line(0);
    view.unmount();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
    expect(first.signal.aborted).toBe(true);
  });

  it("never looks finished while more is being written", async () => {
    open();
    await say("Is the work late?");
    const first = await line(0);
    await first.send("statement", record("DEMO first line."));
    // The service goes quiet after its first line. A line says it is still at work.
    expect(await screen.findByText("Still writing", {}, { timeout: 2500 })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Looked at/ })).toBeNull();
    await first.send("done", DONE);
    expect(screen.queryByText("Still writing")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("sends once however fast Enter is pressed, and never an empty message", async () => {
    open();
    await userEvent.type(box(), "{Enter}   {Enter}");
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.clear(box());
    await userEvent.type(box(), "Is it late?{Enter}{Enter}{Enter}");
    await line(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops at once and keeps what had arrived", async () => {
    open();
    await say("Is the work late?");
    const first = await line(0);
    await first.send("statement", record("DEMO kept line."));
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(first.signal.aborted).toBe(true);
    expect(screen.getByText("Stopped here.")).toBeInTheDocument();
    expect(document.body).toHaveTextContent("DEMO kept line.");
  });

  it("keeps a cut-off answer, says it was cut off, and asks again from the same point", async () => {
    open();
    await say("Is the work late?");
    const first = await line(0);
    await first.send("statement", record("DEMO half."));
    await first.end();
    expect(await screen.findByText(/^The answer was cut off here/, { selector: "p.ask-in" })).toBeInTheDocument();
    expect(document.body).toHaveTextContent("DEMO half.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect((await line(1)).body).toMatchObject({ message: "Is the work late?", thread: null });
    // The same question tried once more is one question, counted without a word of it.
    expect(vi.mocked(trackEvent).mock.calls.filter(([name]) => name === "question_asked")).toEqual([["question_asked", { project_id: "1", tag: "medium" }]]);
  });

  it("changes the last question in place, without its old answer in the conversation", async () => {
    open();
    await say("First DEMO question?");
    const first = await line(0);
    await first.send("statement", record("DEMO old answer."));
    await first.send("done", DONE);
    await userEvent.click(await screen.findByRole("button", { name: "Edit question" }));
    expect(box()).toHaveValue("First DEMO question?");
    await userEvent.clear(box());
    await say("Second DEMO question?");
    expect((await line(1)).body).toMatchObject({ message: "Second DEMO question?", thread: null });
    expect(document.body).not.toHaveTextContent("DEMO old answer.");
    expect(document.body).not.toHaveTextContent("First DEMO question?");
  });

  it("sends the chosen effort, and keeps it for the visit", async () => {
    open();
    await userEvent.click(screen.getByRole("button", { name: "Effort: Medium" }));
    const menu = screen.getByRole("menu", { name: "Effort" });
    expect(within(menu).getByRole("menuitemradio", { name: /Medium/ })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByRole("button", { name: "Effort: High" })).toHaveFocus();
    await say("Is the work late?");
    expect((await line(0)).body).toMatchObject({ effort: "high" });
    effortChoice.forget();
    expect(effortChoice.get()).toBe("high");
  });

  it.each([
    [404, {}, /Typed questions are not available right now/],
    [429, { error: { code: "rate_limited" } }, /That was a lot of questions/],
    [503, { error: { code: "busy" } }, /answering as many people as it can/],
    [500, {}, /answering as many people as it can/],
  ])("offers ready answers when the service says %s, and guesses nothing", async (status, body, words) => {
    answer = new Response(JSON.stringify(body), { status });
    open();
    await say("Is the work late?");
    expect(await screen.findByText(words, { selector: "p.ask-in" })).toBeInTheDocument();
    expect(screen.getByText("These answers are ready now:")).toBeInTheDocument();
    expect(screen.getByTestId("grade-letter")).toHaveTextContent("B+");
  });

  describe("when today's free questions run out", () => {
    const today = (left: number) => ({ left, per_day: 10, uses: { instant: 1, medium: 1, high: 2 }, resets_at: new Date(Date.now() + 3_600_000).toISOString() });
    const items = { items: ["DEMO from the record?", "DEMO needs the AI?"], uses_question: [0, 1] };

    it("keeps the answer from the record, says why under it, and sells nothing", async () => {
      open();
      await say("Is the work late?");
      const first = await line(0);
      await first.send("statement", record("DEMO from the record."));
      await first.send("follow_ups", items);
      await first.send("done", { ...DONE, visitor: "demo-pass", allowance: today(0), limited: "visitor", notice: "DEMO limit reason" });
      const panel = await screen.findByRole("region", { name: "Free questions for today" });
      expect(document.body).toHaveTextContent("DEMO from the record.");
      // Once for the eye. The other is the page's one status region, for a screen reader.
      expect(screen.getAllByText("DEMO limit reason").filter((one) => !one.closest("[role=status], .sr-only"))).toHaveLength(1);
      expect(panel).toHaveTextContent("You get 10 free AI questions a day.");
      expect(panel).toHaveTextContent("still free");
      expect(panel).not.toHaveTextContent(/₹|buy|pack/i);
      expect(screen.getByRole("button", { name: "DEMO from the record?" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /DEMO needs the AI/ })).toBeNull();
    });

    it.each(["connection", "everyone"])("never puts it down to this person when the reason is %s", async (limited) => {
      open();
      await say("Is the work late?");
      const first = await line(0);
      await first.send("done", { ...DONE, visitor: null, allowance: today(7), limited, notice: null });
      const panel = await screen.findByRole("region", { name: "Free questions for today" });
      expect(panel).toHaveTextContent("AI answers are paused for now.");
      expect(document.body).not.toHaveTextContent(/you have used|you get|questions left/i);
    });

    it("sends the pass back with the next question and nowhere else, and drops it when the day is over", async () => {
      open();
      await say("Is the work late?");
      let next = await line(0);
      expect(next.body).not.toHaveProperty("visitor");
      await next.send("done", { ...DONE, visitor: null, allowance: today(10), limited: null });
      expect(localStorage.getItem("crux-pass")).toBeNull();
      await say("And the land?");
      next = await line(1);
      await next.send("done", { ...DONE, visitor: "demo-pass", allowance: today(9), limited: null });
      reloadAllowance();
      await say("And the price?");
      next = await line(2);
      expect(next.body).toMatchObject({ visitor: "demo-pass" });
      await next.send("done", { ...DONE, visitor: "demo-pass", allowance: today(8), limited: null });
      expect(currentPass(Date.now() + 3_700_000)).toBeNull();
      expect(localStorage.getItem("crux-pass")).toBeNull();
    });

    it("says quietly which next question takes one, and follows the level", async () => {
      open();
      await say("Is the work late?");
      const first = await line(0);
      await first.send("statement", record("DEMO line."));
      await first.send("follow_ups", items);
      await first.send("done", { ...DONE, visitor: "demo-pass", allowance: today(2), limited: null });
      expect(await screen.findByRole("button", { name: "DEMO needs the AI? Uses 1 free question" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "DEMO from the record?" })).toBeInTheDocument();
      expect(document.body).toHaveTextContent("2 free questions left today. Free questions return at");
      act(() => effortChoice.set("high"));
      expect(screen.getByRole("button", { name: /Uses 2 free questions/ })).toBeInTheDocument();
    });
  });

  it("shines only while the service says it is working", async () => {
    const { container } = open();
    await say("Is the work late?");
    const first = await line(0);
    expect(screen.queryByTestId("working-line")).toBeNull();
    await first.send("statement", record("DEMO from the record."));
    expect(container.querySelector(".ask-sweep, .ask-word")).toBeNull();
    await first.send("status", { text: "DEMO thinking" });
    expect(screen.getByTestId("working-line")).toHaveTextContent("DEMO thinking");
    await first.send("done", DONE);
    expect(container.querySelector(".ask-sweep")).toBeNull();
  });

  it("shows what the service writes as plain text only", async () => {
    const { container } = open();
    await say("Is the work late?");
    const first = await line(0);
    await first.send("statement", { ...record("<img src=x onerror=alert(1)> [DEMO](https://evil.example)"), sources: [{ name: "DEMO", dated: null, url: "javascript:alert(1)" }] });
    expect(container.querySelector("img[src='x']")).toBeNull();
    expect(container.querySelector("a[href*='evil'], a[href^='javascript']")).toBeNull();
    expect(document.body).toHaveTextContent("<img src=x onerror=alert(1)>");
  });
});

describe("Ask CRUX about something on the page", () => {
  it("attaches the words, keeps what was typed, sends nothing, then sends both together", async () => {
    open();
    await userEvent.type(box(), "What is this?");
    act(() => { offerQuote(makeQuote("DEMO  selected\nwords", { type: "check", check_id: "D" }, "1")!); });
    expect(await screen.findByText("DEMO selected words")).toBeInTheDocument();
    expect(box()).toHaveValue("What is this?");
    await waitFor(() => expect(box()).toHaveFocus());
    expect(fetchMock).not.toHaveBeenCalled();
    // A second selection takes the place of the first.
    act(() => { offerQuote(makeQuote("DEMO other words", { type: "text" }, "1")!); });
    expect(screen.queryByText("DEMO selected words")).toBeNull();
    await userEvent.keyboard("{Enter}");
    expect((await line(0)).body).toMatchObject({ message: "What is this?", quote: { text: "DEMO other words", about: { type: "text" }, project_id: "1" } });
  });

  it("waits for a question before it can be sent, and lets the words be taken off", async () => {
    open();
    act(() => { offerQuote(makeQuote("DEMO words")!); });
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await userEvent.keyboard("{Enter}");
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /Remove/ }));
    expect(screen.queryByText("DEMO words")).toBeNull();
  });
});

describe("where to start", () => {
  it("shows the stored points, reorders them for the reader, and asks with one tap", async () => {
    open();
    const section = document.querySelector<HTMLElement>("#where-to-start")!;
    const order = () => within(section).getAllByText(/^DEMO (pace|price) is/).map((node) => node.textContent);
    expect(order()).toEqual(["DEMO pace is behind", "DEMO price is close"]);
    expect(section).toHaveTextContent("Worth a closer look");
    expect(section).toHaveTextContent("Reassuring");
    await userEvent.click(within(section).getByRole("button", { name: "Investing" }));
    expect(order()).toEqual(["DEMO price is close", "DEMO pace is behind"]);
    await userEvent.click(within(section).getByRole("button", { name: /DEMO question\?/ }));
    expect((await line(0)).body).toMatchObject({ message: "DEMO question?", project_id: "1", need: "investing" });
  });
});

describe("facts from the records, while the AI thinks", () => {
  const FACTS = { items: [{ ...record("DEMO grade is B."), section: "answer", format: "text", early: true }, { ...record("DEMO date is far."), section: "answer", format: "text", early: true }] };
  const facts = () => screen.getByTestId("record-facts");
  const WAITING = "From the records, while I think it through";

  it("stand in their own box with their sources, keep their place when the answer comes, and lose only the words about waiting", async () => {
    open();
    await say("DEMO question?");
    const first = await line(0);
    await first.send("status", { text: "DEMO weighing" });
    await first.send("facts", FACTS);
    expect(facts()).toHaveAccessibleName(WAITING);
    expect(within(facts()).getAllByRole("listitem")).toHaveLength(2);
    expect(within(facts()).getAllByRole("button", { name: /^Source: DEMO register/ })).toHaveLength(2);
    // Heard in the same live region as the answer, and the line that says it is at work goes on.
    expect(facts().closest('[aria-live="polite"]')).not.toBeNull();
    expect(screen.getByTestId("working-line")).toHaveTextContent("DEMO weighing");
    const box = facts();
    await first.send("statement", record("DEMO the answer."));
    expect(facts()).toBe(box);
    expect(facts()).toHaveAccessibleName("From the records");
    expect(facts()).not.toHaveTextContent("DEMO the answer.");
    expect(box.compareDocumentPosition(screen.getByText((_text, node) => node?.tagName === "P" && node.textContent?.includes("DEMO the answer.") === true)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await first.send("done", DONE);
    expect(facts()).toHaveAccessibleName("From the records");
  });

  it("come after a line the record has already answered with, and still wait for the AI", async () => {
    open();
    await say("DEMO question?");
    const first = await line(0);
    await first.send("statement", record("DEMO the date."));
    await first.send("facts", FACTS);
    expect(facts()).toHaveAccessibleName(WAITING);
    expect(facts().compareDocumentPosition(screen.getByText(/DEMO the date\./)) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it("stay when it is stopped or cut off, and the page says that no answer came", async () => {
    open();
    await say("DEMO question?");
    const first = await line(0);
    await first.send("facts", FACTS);
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(screen.getByText("Stopped before an answer arrived.")).toBeInTheDocument();
    expect(facts()).toHaveAccessibleName("From the records");
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    const second = await line(1);
    expect(screen.queryByTestId("record-facts")).toBeNull();
    await second.send("facts", FACTS);
    await second.end();
    expect((await screen.findAllByText("The connection was cut before an answer arrived.")).length).toBeGreaterThan(0);
    expect(facts()).toHaveAccessibleName("From the records");
  });

  it("an older server sends none, and nothing takes their place", async () => {
    open();
    await say("DEMO question?");
    const first = await line(0);
    await first.send("statement", record("DEMO the answer."));
    await first.send("done", DONE);
    expect(screen.queryByTestId("record-facts")).toBeNull();
    expect(screen.queryByText(/From the records/)).toBeNull();
  });
});

describe("check what they told you", () => {
  it("is open, in view and named to a screen reader for someone sent to it from the landing page", async () => {
    window.history.replaceState({}, "", "/ask");
    const intoView = vi.fn();
    Element.prototype.scrollIntoView = intoView;
    listedId = "13413"; // One of the projects CRUX has launched with: only those are offered here.
    handOff({ claim: true });
    render(<StrictMode><AskChat typedQuestions /></StrictMode>);
    const section = await screen.findByRole("region", { name: "Check what they told you" });
    expect(within(section).getByRole("heading", { name: "Check what they told you" })).toHaveFocus();
    expect(intoView.mock.contexts).toContain(section);
    expect(lines).toHaveLength(0);
  });

  it("puts each claim beside the filing, in words, and ends with questions to take along", async () => {
    open();
    const section = screen.getByRole("region", { name: "Check what they told you" });
    await userEvent.type(within(section).getByRole("textbox", { name: "What you were told" }), "DEMO claims");
    await userEvent.click(within(section).getByRole("button", { name: "Check against the filing" }));
    const first = await line(0);
    expect(first.body).toMatchObject({ message: "DEMO claims", project_id: "1", mode: "check_claims" });
    expect(vi.mocked(trackEvent).mock.calls.filter(([name]) => name === "claim_checked" || name === "question_asked")).toEqual([["claim_checked", { project_id: "1", tag: "medium" }]]);
    await first.send("claim", { id: "1", said: "DEMO ready soon", result: "differs", filed: "DEMO date 2029-04-30", source: "DEMO register", as_of: "2026-11-04", note: null, ask_builder: "DEMO which date?" });
    await first.send("claim", { id: "2", said: "DEMO no cases", result: "partly_checked", filed: "DEMO some courts", source: null, as_of: null, note: null, ask_builder: null });
    await first.send("done", DONE);
    expect(await screen.findByText("Different from the filing")).toBeInTheDocument();
    expect(screen.getByText("Only partly checked")).toBeInTheDocument();
    expect(document.body).toHaveTextContent("as of 4 Nov 2026");
    expect(within(screen.getByRole("region", { name: "Questions for the site visit" })).getByText("DEMO which date?")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/\b(lied|lying|false|misleading)\b/i);
    expect(JSON.stringify({ ...window.sessionStorage, ...window.localStorage })).not.toContain("DEMO claims");
  });
});

describe("a level that staff switched off", () => {
  const highOff = { chat: true, efforts: { instant: true, medium: true, high: false } }, allOn = { chat: true, efforts: { instant: true, medium: true, high: true } };
  const look = () => act(async () => { await live.refresh(0); });
  const picker = (name: string) => screen.getByRole("button", { name });
  const item = (name: RegExp) => screen.getByRole("menuitemradio", { name });

  it("is shown as resting, cannot be chosen, and gives the reader their own choice back later", async () => {
    effortChoice.set("high");
    switched = highOff;
    open();
    expect(picker("Effort: High")).toBeInTheDocument();
    await look();
    await userEvent.click(picker("Effort: Medium"));
    expect(item(/^High/)).toHaveTextContent("HighResting for now");
    expect(item(/^High/)).toHaveAttribute("aria-disabled", "true");
    expect(item(/^High/)).toHaveAttribute("aria-checked", "false");
    expect(item(/^Medium/)).toHaveAttribute("aria-checked", "true");
    await userEvent.click(item(/^High/));
    expect(item(/^High/)).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await say("Is the work late?");
    expect((await line(0)).body).not.toHaveProperty("effort");
    switched = allOn;
    await look();
    expect(picker("Effort: High")).toBeInTheDocument();
  });

  it("is learned of when the list is opened", async () => {
    effortChoice.set("high");
    switched = highOff;
    open();
    await userEvent.click(picker("Effort: High"));
    await waitFor(() => expect(item(/^High/)).toHaveTextContent("Resting for now"));
  });

  it("is said in Gujarati too", async () => {
    forgetLanguage(gu);
    switched = highOff;
    open();
    await look();
    await userEvent.click(picker("જવાબની રીત: મધ્યમ"));
    expect(item(/^ઊંડાણથી/)).toHaveTextContent("હમણાં માટે બંધ છે");
  });

  it("is named under the answer when this page still offered it, and the count follows the level that answered", async () => {
    effortChoice.set("high");
    open();
    await say("Is the work late?");
    const first = await line(0);
    expect(first.body).toMatchObject({ effort: "high" });
    switched = highOff;
    await first.send("statement", record("DEMO line."));
    await first.send("follow_ups", { items: ["DEMO next?"], uses_question: [1] });
    await first.send("done", { ...DONE, visitor: "demo-pass", allowance: { left: 9, per_day: 10, uses: { instant: 1, medium: 1, high: 2 }, resets_at: "2126-12-24T18:30:00.000Z" }, level: { used: "medium", off: "high" } });
    expect(await screen.findByText("Answered with Medium. High is resting.")).toBeInTheDocument();
    // The page has learned of it by itself.
    await waitFor(() => expect(picker("Effort: Medium")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /DEMO next/ })).toHaveTextContent("Uses 1 free question");
    switched = allOn;
    await look();
    expect(screen.getByRole("button", { name: /DEMO next/ })).toHaveTextContent("Uses 2 free questions");
  });

  it("says nothing when the asked level answered, or no AI wrote anything", async () => {
    open();
    await say("One?");
    await (await line(0)).send("statement", record("DEMO line."));
    await lines[0]!.send("done", { ...DONE, level: { used: "medium", off: null } });
    await say("Two?");
    await (await line(1)).send("statement", record("DEMO other."));
    await lines[1]!.send("done", { ...DONE, level: { used: null, off: "high" } });
    expect(screen.queryByText(/Answered with/)).toBeNull();
  });

  it("with all of them off, none is chosen and the reason is given", async () => {
    switched = { chat: true, efforts: { instant: false, medium: false, high: false } };
    open();
    await look();
    await userEvent.click(picker("Effort: Records only"));
    expect(screen.getAllByRole("menuitemradio", { checked: false })).toHaveLength(3);
    expect(screen.getByText(/All levels are resting for now/)).toBeInTheDocument();
  });

  it("the whole chat off is said calmly, and is gone when it is on again", async () => {
    switched = { ...allOn, chat: false };
    open();
    await look();
    expect(screen.getByText(/The chat is resting for now/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Effort/ })).toBeNull();
    expect(box()).toBeEnabled();
    switched = allOn;
    await look();
    expect(screen.queryByText(/resting/)).toBeNull();
    expect(picker("Effort: Medium")).toBeInTheDocument();
  });

  it("without an answer from the address everything is offered as before", async () => {
    effortChoice.set("high");
    open();
    await look();
    await userEvent.click(picker("Effort: High"));
    expect(screen.queryByText(/Resting/)).toBeNull();
    expect(item(/^High/)).not.toHaveAttribute("aria-disabled");
  });
});
