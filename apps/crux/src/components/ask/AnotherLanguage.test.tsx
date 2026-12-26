import { asideUsage } from "@/lib/ask/usage-in-tests";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { buildChecklist } from "@/lib/ask/checklist";
import { accountStore, reloadStores } from "@/lib/ask/kept-account";
import { refFrom } from "@/lib/ask/project-ref";
import { shownPayload } from "@/lib/ask/shown";
import { resetVisit } from "@/lib/ask/visit";
import { WordsContext } from "@/lib/ask/words";
import { en, type Words } from "@/lib/ask/words/en";
import { LimitPanel } from "./LimitPanel";
import { service } from "@/test/clerk";
import AskChat from "./AskChat";

/**
 * Every screen of the chat, shown in an invented language: the English texts between ⟦ and ⟧. Anything outside the
 * marks that is not from a record is a text someone wrote straight into a component, and would stay English for ever.
 */
vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

function marked(value: unknown): unknown {
  if (typeof value === "string") return `⟦${value}⟧`;
  if (typeof value === "function") return (...given: unknown[]) => `⟦${(value as (...all: unknown[]) => string)(...given)}⟧`;
  if (Array.isArray(value)) return value.map(marked);
  return Object.fromEntries(Object.entries(value as object).map(([key, item]) => [key, marked(item)]));
}
const other = marked(en) as Words;

const base = createMockGradePayload();
const step = (check_id: "D" | "L", status: "warn" | "missing") => ({ check_id, label: `DEMO step ${check_id}`, finding: `DEMO finding ${check_id}`, status });
// A launch project: its grade is final, so nothing on the page may call it test data.
const PAYLOAD = {
  ...base,
  project: { ...base.project, project_id: "19180", name: "DEMO Heights", promoter_name: null },
  grading_steps: [step("D", "warn"), step("L", "missing")],
  checks: base.checks.map((check) => (check.check_id === "Z" ? { ...check, state: "not_assessed" as const, score: null, reason: null } : check)),
  starting_points: [{ id: "a", check_id: "D" as const, tone: "look_closer" as const, strength: 3 as const, saw: "DEMO pace is behind", why: "DEMO why", ask_crux: "DEMO question?", ask_builder: "DEMO for the builder?", suits: ["living" as const] }],
  buyer_notes: [{ id: "n", check_id: "L" as const, label: "DEMO note", text: "DEMO note text", source: "DEMO plan", as_of: "2026-10-01" }],
  helpful_papers: [{ paper: "DEMO paper", helps: ["L" as const, "B" as const] }],
};
const WITHOUT = { ...PAYLOAD, project: { ...PAYLOAD.project, project_id: "13413", name: "DEMO Lake" }, public_status: "not_graded_yet" as const, display_mode: "not_graded" as const, grade_letter: null, not_graded_reason: null, overall: { ...base.overall, band: null, score: null } };
const ROWS = [PAYLOAD, WITHOUT].map((payload) => createMockIndexRow({ id: payload.project.project_id, n: payload.project.name, g: payload.grade_letter, m: payload.display_mode, t: ["near_metro"], ga: payload.graded_at, ra: payload.records_checked_at }));

const strings = (value: unknown): string[] => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);
const FROM_RECORDS = [...strings([PAYLOAD, WITHOUT, ROWS]), "English", "ગુજરાતી", "CRUX", "by", "ComfHutt", "Gharana", "The Grand Serenity", "you@example.com"];
const HEARD = ["aria-label", "title", "placeholder", "alt"];

/** What is left of a text once everything between the marks is taken away. */
function outside(text: string): string {
  let rest = text;
  for (let before = ""; before !== rest;) { before = rest; rest = rest.replace(/⟦[^⟦⟧]*⟧/g, ""); }
  return rest.replace(/\s+/g, " ").trim();
}
function leftInEnglish(said: string[] = []): string[] {
  const known = [...FROM_RECORDS, ...said];
  const found = new Set<string>();
  const look = (text: string) => {
    const rest = outside(text).replace(/^[:;,]\s*|\s*[:;,]$/g, "");
    if (/\p{L}{2}/u.test(rest) && !rest.split(/\s*[·,]\s*/).every((part) => known.some((item) => item.replace(/\s+/g, " ").includes(part.replace(/\.$/, ""))))) found.add(rest);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) look(walker.currentNode.textContent ?? "");
  for (const element of document.querySelectorAll("*")) for (const name of HEARD) look(element.getAttribute(name) ?? "");
  return [...found];
}

const show = (chat: Parameters<typeof AskChat>[0]) => render(<WordsContext value={other}><AskChat typedQuestions {...chat} /></WordsContext>);
const page = (payload: typeof PAYLOAD | typeof WITHOUT) => ({ projectId: payload.project.project_id, result: payload.grade_letter ? { kind: "graded" as const, payload } : { kind: "not_graded" as const, payload, reason: "English reason from the server" } }) as Parameters<typeof AskChat>[0]["initial"];
const press = async (name: string | RegExp, at = 0) => { await userEvent.click((await screen.findAllByRole("button", { name }))[at]!); };
const text = (value: string) => `⟦${value}⟧`;

/** Replies the answering service gives, one for each request. */
let replies: (Response | (() => Response))[] = [];
const stream = (...events: [string, unknown][]) => () => new Response(events.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });
const refused = (status: number, code: string) => () => new Response(JSON.stringify({ error: { code, message: "English message" } }), { status, headers: { "retry-after": "7200" } });
const DONE = { outcome: "answered", thread: null, project_id: "19180", notice: null, visitor: "demo-pass", allowance: { left: 2, per_day: 10, uses: { instant: 1, medium: 1, high: 2 }, resets_at: "2126-12-24T18:30:00.000Z" }, limited: null };

beforeEach(() => {
  replies = [];
  vi.stubGlobal("fetch", asideUsage(vi.fn(async () => { const next = replies.shift(); if (!next) throw new TypeError("nothing to answer"); return typeof next === "function" ? next() : next; }) as typeof fetch));
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  provider = createFg1DataProvider({
    fixtureMode: false,
    api: {
      getIndex: async () => createMockPublicIndex(ROWS),
      getGrade: async (id) => createMockGradeResponse(id === "19180" ? PAYLOAD : WITHOUT),
      getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
    },
  });
  window.sessionStorage.clear();
  window.localStorage.clear();
  reloadStores();
  resetVisit();
  service.reset();
  window.history.replaceState({}, "", "/ask");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("the chat in another language", () => {
  it("has no English of its own on the first screen", async () => {
    show({});
    await screen.findByRole("button", { name: "Gharana" });
    await screen.findByText(text("Or start with something CRUX noticed"));
    await press(text("Open menu"));
    await press(text("About CRUX"));
    expect(leftInEnglish()).toEqual([]);
    await press(/Paste the builder’s/);
    await userEvent.type(screen.getByRole("textbox", { name: text("Type a project, builder or area") }), "DEMO");
    await waitFor(() => expect(screen.getAllByText("DEMO Lake").length).toBeGreaterThan(0));
    expect(leftInEnglish()).toEqual([]);
  });

  it("has none on a graded project, its ready answers and its sign-in prompt", async () => {
    show({ initial: page(PAYLOAD) });
    await press(/⟦Reassuring|Question for the builder/);
    await press(/^⟦L /);
    for (const question of Object.values(en.questions)) await press(text(question));
    expect(document.body).not.toHaveTextContent("Test data");
    expect(leftInEnglish()).toEqual([]);
    await press(new RegExp(en.tools.save), 0);
    expect(leftInEnglish()).toEqual([]);
  });

  it("has none on a project without a grade", async () => {
    show({ initial: page(WITHOUT) });
    await screen.findAllByText(text("Not graded yet"));
    expect(leftInEnglish()).toEqual([]);
  });

  it("has none in a finished answer, a claim check, a limit or a failure", async () => {
    show({ initial: page(PAYLOAD) });
    const box = () => screen.getByRole("textbox", { name: text("Ask a question or type another project") });
    const ask = async (question: string, reply: () => Response) => {
      replies = [reply];
      await userEvent.click(box());
      await userEvent.paste(question);
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(replies).toHaveLength(0));
      await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
    };
    const said = ["DEMO is it late?", "DEMO line one", "DEMO line two", "DEMO next?", "DEMO told", "DEMO filed", "DEMO form", "DEMO ask", "DEMO reading"];
    await ask(said[0]!, stream(
      ["status", { text: "DEMO reading" }],
      ["statement", { kind: "record", label: null, text: said[1], project_id: "19180", sources: [{ name: "DEMO form", dated: "2026-11-04", url: "https://example.org/" }] }],
      ["statement", { kind: "general", label: null, text: said[2], project_id: null, sources: [] }],
      ["claim", { id: "c", said: said[4], result: "differs", filed: said[5], source: said[6], as_of: "2026-10-01", note: null, ask_builder: said[7] }],
      ["claim", { id: "d", said: said[4], result: "cannot_check", filed: null, source: null, as_of: null, note: null, ask_builder: null }],
      ["follow_ups", { items: [said[3]], uses_question: [1] }], ["done", DONE],
    ));
    expect(document.body).toHaveTextContent("⟦2 free questions left today.⟧ ⟦Free questions return at midnight, India time.⟧");
    await press(/Looked at 1 record/);
    expect(leftInEnglish(said)).toEqual([]);
    for (const reply of [refused(429, "rate_limited"), refused(429, "daily_limit"), stream(["status", { text: "DEMO reading" }], ["follow_ups", { items: [said[3]], uses_question: [0] }], ["done", { ...DONE, limited: "connection" }]), refused(503, "busy"), refused(400, "bad"), stream()]) {
      await ask(said[0]!, reply);
      expect(leftInEnglish(said)).toEqual([]);
    }
  }, 20_000);

  it("has none on the saved, compare and checklist screens", async () => {
    service.signedIn("user_demo");
    const store = accountStore("user_demo");
    await store.save([refFrom(PAYLOAD), refFrom(WITHOUT)]);
    await store.putChecklist(refFrom(PAYLOAD), buildChecklist(shownPayload(PAYLOAD, other), other, en, PAYLOAD));
    for (const [view, ready] of [["saved", en.kept.compareProjects], ["compare", en.kept.compareSource], ["checklist", en.kept.checklistFoot]] as const) {
      const screenShown = show({ initialView: view });
      await screen.findByText(text(ready));
      expect(leftInEnglish()).toEqual([]);
      screenShown.unmount();
    }
  });

  it("has none in the pack offer", () => {
    render(<WordsContext value={other}><LimitPanel limited="visitor" why={null} today={{ left: 0, perDay: 1000, uses: { instant: 1, medium: 1, high: 2 }, resetsAt: "2026-12-24T12:00:00Z" }} questions={["why"]} projectName="DEMO Heights" onQuestion={() => {}} pack={{ questions: 1000, priceInr: 1000, href: "/x", sample: true }} /></WordsContext>);
    expect(leftInEnglish()).toEqual([]);
  });

  it("keeps a tick on its item when the language changes", () => {
    const english = buildChecklist(shownPayload(PAYLOAD, en), en, en, PAYLOAD);
    const changed = buildChecklist(shownPayload(PAYLOAD, other), other, en, PAYLOAD);
    expect(changed.map((item) => item.key)).toEqual(english.map((item) => item.key));
    expect(new Set(english.map((item) => item.key)).size).toBe(english.length);
    expect(changed[0]!.label).not.toBe(english[0]!.label);
  });
});
