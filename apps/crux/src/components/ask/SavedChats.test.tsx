import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chatDays, chatStore } from "@/lib/ask/chats";
import { reloadStores } from "@/lib/ask/kept-account";
import { resetVisit } from "@/lib/ask/visit";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { service } from "@/test/clerk";
import { createChats } from "../../../scripts/preview/chats.mjs";
import AskChat from "./AskChat";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

type Call = { method: string; path: string; token: string | null; body: Record<string, unknown> | null };
type Chats = ((request: Call & { query: URLSearchParams }) => { status: number; body: Record<string, never> }) & {
  keep: (item: object) => { chat_id: string }; after: (item: object) => { kept: object; thread: string };
};
const ONE = "00000000-0000-4000-8000-000000000001", TWO = "00000000-0000-4000-8000-000000000002";
const base = createMockGradePayload();
const PAYLOAD = { ...base, project: { ...base.project, project_id: "1", name: "DEMO Heights" } };
const initial = { projectId: "1", result: { kind: "graded" as const, payload: PAYLOAD } };
const slow = { timeout: 5000 };

let chats: Chats;
let calls: Call[];
let gradeNow: string;
let hidden: boolean;
let down: "no" | "all" | "list";
let answers: { kept?: object | null };
const asks = () => calls.filter(({ path }) => path === "ask");
const readies = () => calls.filter(({ path }) => path === "/ready");
const nav = () => within(screen.getAllByRole("navigation")[0]!);
const listed = () => nav().findByRole("region", { name: "Your chats" }, slow);
const say = (text: string) => userEvent.type(screen.getByRole("textbox", { name: /Ask|Type/ }), `${text}{Enter}`);
const line = (text: string) => ({ kind: "record", label: "Delivery", text, project_id: "1", sources: [{ name: "DEMO register", dated: "2026-11-04", url: null }] });
const past = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const seed = (token: string, chat: string, turn: object) => chats.keep({ token, chat, turn: { projects: ["1"], mode: "ask", lines: [], ...turn } });

beforeEach(() => {
  gradeNow = "g1"; hidden = false; down = "no"; answers = {}; calls = [];
  chats = (createChats as unknown as (lookup: (id: string) => object | null) => Chats)((id) => (id === "1" && !hidden ? { name: "DEMO Heights", gradeId: gradeNow, gradedAt: "2026-12-01T00:00:00Z" } : null));
  provider = createFg1DataProvider({ fixtureMode: false, api: {
    getIndex: async () => createMockPublicIndex([createMockIndexRow({ id: "1", n: "DEMO Heights", t: [] })]), getGrade: async () => createMockGradeResponse(PAYLOAD),
    getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
  } });
  chatStore(null);
  sessionStorage.clear(); localStorage.clear(); reloadStores(); resetVisit(); service.reset();
  window.history.replaceState({}, "", "/ask");
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(String(input), "http://crux.test");
    const token = new Headers(init.headers).get("authorization")?.replace("Bearer ", "") ?? null;
    const body = init.body ? JSON.parse(String(init.body)) as Record<string, unknown> : null;
    const method = init.method ?? "GET";
    if (url.pathname.endsWith("/public/ask")) {
      calls.push({ method, path: "ask", token, body });
      const text = `DEMO answer to ${String(body!.message)}`;
      const { kept, thread } = chats.after({ token, thread: body!.thread, replaces: body!.replaces, turn: { mode: body!.mode ?? "ask", question: body!.message, lines: [line(text)], projects: ["1"] } });
      const events = [["statement", line(text)], ["done", { outcome: "answered", thread, project_id: "1", notice: null, ...(answers.kept === null ? {} : { kept: answers.kept ?? kept }) }]];
      return new Response(events.map(([name, data]) => `event: ${name as string}\ndata: ${JSON.stringify(data)}\n\n`).join(""), { headers: { "content-type": "text/event-stream" } });
    }
    const at = url.pathname.indexOf("/crux/chats");
    if (at < 0) return new Response("{}", { status: 503 });
    const path = url.pathname.slice(at + "/crux/chats".length);
    calls.push({ method, path, token, body });
    if (down === "all" || (down === "list" && path === "")) return Response.json({ success: false, error: { code: "CHATS_UNAVAILABLE" } }, { status: 503 });
    const { status, body: reply } = chats({ method, path, query: url.searchParams, token, body });
    return Response.json(reply, { status });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const twoOld = () => {
  seed("user_a", ONE, { at: past(0), question: "DEMO is it on time?", lines: [line("DEMO old line.")] });
  seed("user_a", TWO, { at: past(40), question: "DEMO older question", lines: [line("DEMO other line.")] });
};

describe("the list of chats", () => {
  it("puts them under their day, newest first, by the first question", async () => {
    twoOld();
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    const list = within(await listed());
    expect(list.getAllByRole("heading", { level: 3 }).map((item) => item.textContent)).toEqual(["Today", "Earlier"]);
    expect(list.getAllByRole("button", { name: /^DEMO/ }).map((item) => item.textContent)).toEqual(["DEMO is it on time?", "DEMO older question"]);
  });

  it("knows yesterday by the calendar, not by 24 hours", () => {
    const now = new Date(2026, 11, 25, 0, 30);
    const row = (at: Date) => ({ id: at.toISOString(), title: null, projects: [], updatedAt: at.toISOString() });
    expect(chatDays([row(new Date(2026, 11, 25, 0, 1)), row(new Date(2026, 11, 24, 23, 59)), row(new Date(2026, 11, 23, 23, 59))], now).map(({ day }) => day)).toEqual(["today", "yesterday", "earlier"]);
  });

  it("is not there for someone signed out, and nothing is sent about them", async () => {
    render(<AskChat typedQuestions initial={initial} />);
    await say("DEMO question one");
    expect(await screen.findByText(/DEMO answer to DEMO question one/)).toBeInTheDocument();
    expect(calls.map(({ path, token }) => [path, token])).toEqual([["ask", null]]);
    expect(nav().queryByRole("region", { name: "Your chats" })).toBeNull();
    expect(nav().getByText(/find your chats again\..* chats are not saved/)).toBeInTheDocument();
    expect(screen.getByText("CRUX is AI and can make mistakes. Not a valuation.")).toBeInTheDocument();
  });

  it("stays away when the service is missing, and the chat works as before", async () => {
    down = "all";
    answers.kept = null;
    service.signedIn("user_a");
    render(<AskChat typedQuestions initial={initial} />);
    expect(await screen.findByRole("button", { name: "Sign out" }, slow)).toBeInTheDocument();
    await say("DEMO question one");
    expect(await screen.findByText(/DEMO answer to DEMO question one/, undefined, slow)).toBeInTheDocument();
    expect(nav().queryByRole("region", { name: "Your chats" })).toBeNull();
    expect(document.body).not.toHaveTextContent(/could not be saved|chats are not saved/);
  });

  it("renames one, and deletes one only after asking", async () => {
    twoOld();
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    await userEvent.click(within(await listed()).getByRole("button", { name: "Rename or delete: DEMO older question" }));
    const dialog = within(screen.getByRole("dialog", { name: "Rename or delete" }));
    await userEvent.clear(dialog.getByRole("textbox", { name: "Name" }));
    await userEvent.type(dialog.getByRole("textbox", { name: "Name" }), "DEMO for my father{Enter}");
    expect(await nav().findByRole("button", { name: "DEMO for my father" })).toBeInTheDocument();

    await userEvent.click(nav().getByRole("button", { name: "Rename or delete: DEMO for my father" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete chat" }));
    expect(calls.some(({ method }) => method === "DELETE")).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("The chat is deleted.")).toBeInTheDocument();
    expect(nav().queryByRole("button", { name: "DEMO for my father" })).toBeNull();
    expect(calls.filter(({ method }) => method === "DELETE").map(({ path }) => path)).toEqual([`/${TWO}`]);
  });
});

describe("opening a chat", () => {
  it("shows it as it was, with its dates, and goes on in the same chat", async () => {
    seed("user_a", ONE, { at: past(1), question: "", mode: "ready", ready: { key: "open", project_id: "1", grade_id: "g1" } });
    seed("user_a", ONE, { at: past(1), question: "DEMO is it on time?", lines: [line("DEMO old line.")] });
    seed("user_a", ONE, { at: past(1), question: "", mode: "ready", ready: { key: "ask_builder", project_id: "1", grade_id: "g1" } });
    gradeNow = "g2";
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    await userEvent.click(within(await listed()).getByRole("button", { name: "DEMO is it on time?" }));
    expect(await screen.findByText(/DEMO old line/)).toBeInTheDocument();
    expect(window.location.pathname).toBe(`/ask/chats/${ONE}`);
    expect(screen.getByText(/^Answered on/)).toBeInTheDocument();
    expect(screen.getByText("DEMO Heights has been graded again since. This is the answer as it was then.")).toBeInTheDocument();
    expect(screen.getAllByText(/The record has changed since, and this shows it as it is now/)).toHaveLength(2);
    // Written again by the page from the record of today.
    expect(screen.getByText("What should I ask the builder?", { selector: "p" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit question" })).toBeNull();
    expect(asks()).toEqual([]);
    expect(calls.some(({ path }) => path.endsWith("/continue"))).toBe(false);

    await say("DEMO and the lift?");
    expect(await screen.findByText(/DEMO answer to DEMO and the lift/, undefined, slow)).toBeInTheDocument();
    expect(calls.filter(({ path }) => path === `/${ONE}/continue`)).toHaveLength(1);
    expect(asks()).toHaveLength(1);
    expect(asks()[0]).toMatchObject({ token: "user_a", body: { thread: expect.stringContaining(ONE) as string } });
    expect(readies()).toEqual([]);
    expect(within(await listed()).getAllByRole("button", { name: /^DEMO/ })).toHaveLength(1);
  });

  it("keeps the parts, the list, the table and the page from the internet", async () => {
    seed("user_a", ONE, { at: past(1), question: "DEMO is it on time?", lines: [
      { ...line("DEMO short."), section: "answer", format: "text" }, { ...line("DEMO one."), section: "record", format: "bullet" },
      { section: "compare", columns: ["Check", "DEMO Heights"], rows: [["Units", "120"]], sources: [] },
      { kind: "web", label: null, section: "web", format: "bullet", text: "DEMO news.", project_id: null, sources: [{ type: "web", title: "DEMO page", url: "https://example.com/a", site: "example.com", seen_at: "2026-12-25" }] },
    ] });
    service.signedIn("user_a");
    window.history.replaceState({}, "", `/ask/chats/${ONE}`);
    render(<AskChat typedQuestions initialView="chats" initialChat={ONE} />);
    expect(await screen.findByRole("heading", { name: "What the record shows" }, slow)).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByRole("cell", { name: "120" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /example\.com/ })).toHaveAttribute("href", "https://example.com/a");
    expect(screen.queryByText(/could not be shown/)).toBeNull();
  });

  it("shows the facts from the records in their box again, apart from the answer", async () => {
    seed("user_a", ONE, { at: past(1), question: "DEMO is it on time?", lines: [line("DEMO first line."), { ...line("DEMO grade is B."), early: true }, line("DEMO the answer.")] });
    service.signedIn("user_a");
    window.history.replaceState({}, "", `/ask/chats/${ONE}`);
    render(<AskChat typedQuestions initialView="chats" initialChat={ONE} />);
    const box = await screen.findByTestId("record-facts", undefined, slow);
    expect(box).toHaveAccessibleName("From the records");
    expect(box).toHaveTextContent("DEMO grade is B.");
    expect(box).not.toHaveTextContent(/DEMO (first line|the answer)/);
  });

  it("opens from its own address, and goes back to it without reading it twice", async () => {
    twoOld();
    service.signedIn("user_a");
    window.history.replaceState({}, "", `/ask/chats/${ONE}`);
    render(<AskChat typedQuestions initialView="chats" initialChat={ONE} />);
    expect(await screen.findByText(/DEMO old line/, undefined, slow)).toBeInTheDocument();
    await userEvent.click(await nav().findByRole("button", { name: "DEMO older question" }));
    expect(await screen.findByText(/DEMO other line/)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("DEMO old line");
    act(() => window.history.back());
    expect(await screen.findByText(/DEMO old line/, undefined, slow)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("DEMO other line");
    expect(window.location.pathname).toBe(`/ask/chats/${ONE}`);
  });

  it("holds back an answer about a hidden project, and says so when a chat is not there", async () => {
    twoOld();
    hidden = true;
    service.signedIn("user_a");
    render(<AskChat typedQuestions initialView="chats" initialChat={ONE} />);
    expect(await screen.findByText("This answer is not shown, because its project is not published right now.", undefined, slow)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("DEMO old line");
  });

  it("never shows one person's chat to another", async () => {
    twoOld();
    service.signedIn("user_b");
    window.history.replaceState({}, "", `/ask/chats/${ONE}`);
    render(<AskChat typedQuestions initialView="chats" initialChat={ONE} />);
    expect(await screen.findByText("This chat is not in your account, or it has been deleted.", undefined, slow)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/DEMO (is it|old)/);
  });

  it("takes the chat and the list off the screen when the person signs out", async () => {
    twoOld();
    service.signedIn("user_a");
    window.history.replaceState({}, "", `/ask/chats/${ONE}`);
    render(<AskChat typedQuestions initialView="chats" initialChat={ONE} />);
    expect(await screen.findByText(/DEMO old line/, undefined, slow)).toBeInTheDocument();
    act(() => service.elsewhere(null));
    await waitFor(() => expect(document.body).not.toHaveTextContent(/DEMO (is it|old|other)/));
    expect(window.location.pathname).toBe("/ask");
    service.alreadyRunning(); // as the real one says of itself once it has loaded
    act(() => service.elsewhere("user_b"));
    expect(await listed()).toHaveTextContent("Your chats will be listed here.");
    expect(document.body).not.toHaveTextContent("DEMO is it");
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toMatch(/DEMO (is it|old|other)/);
  });
});

describe("saving", () => {
  it("puts a first question and the project it followed into one chat, by name only", async () => {
    service.signedIn("user_a");
    render(<AskChat typedQuestions initial={initial} />);
    expect(readies()).toEqual([]); // looking at a shared page is not a chat
    await say("DEMO question one");
    expect(await screen.findByText(/DEMO answer to DEMO question one/, undefined, slow)).toBeInTheDocument();
    expect(readies()).toHaveLength(1);
    expect(readies()[0]!.body).toEqual({ id: expect.any(String) as string, project_id: "1", key: "open", lang: "en" });
    expect(asks()[0]!.token).toBe("user_a");
    await waitFor(() => expect(nav().getAllByRole("button", { name: /^DEMO question/ })).toHaveLength(1));
    expect(screen.getByText("CRUX is AI and can make mistakes. Not a valuation.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "What should I ask the builder?" }));
    await waitFor(() => expect(readies()).toHaveLength(2));
    expect(readies()[1]!.body).toMatchObject({ key: "ask_builder", thread: expect.stringMatching(/^stub\./) as string });
    expect(calls.filter(({ path, method }) => path === "" && method === "GET").length).toBeGreaterThan(1);
  });

  it("puts a changed question in the place of the old one, in the same chat", async () => {
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    await listed();
    await say("DEMO first words?");
    expect(await screen.findByText(/DEMO answer to DEMO first words/, undefined, slow)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit question" }));
    const box = screen.getByRole("textbox", { name: /Ask/ });
    await userEvent.clear(box);
    await userEvent.type(box, "DEMO better words?{Enter}");
    expect(await screen.findByText(/DEMO answer to DEMO better words/, undefined, slow)).toBeInTheDocument();
    expect(asks()[0]!.body).not.toHaveProperty("replaces");
    expect(asks()[1]!.body!.replaces).toEqual(expect.any(String));
    await waitFor(() => expect(nav().getAllByRole("button", { name: /^DEMO/ }).map((item) => item.textContent)).toEqual(["DEMO better words?"]));
  });

  it.each([
    ["failed", "This answer could not be saved in your chats."],
    ["full", "This answer is not in your chats, because there is no room for another chat. Delete one you no longer need."],
    ["long", "This answer is not in your chats, because this chat is full."],
  ])("says plainly at the answer when it was not saved: %s", async (reason, words) => {
    answers.kept = { saved: false, reason };
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    await listed();
    await say("DEMO question?");
    expect(await screen.findByText(words, { exact: false }, slow)).toBeInTheDocument();
  });

  it("stops and starts with the switch in Settings, and deletes all after asking", async () => {
    twoOld();
    service.signedIn("user_a");
    window.history.replaceState({}, "", "/ask/settings");
    render(<AskChat typedQuestions initialView="settings" />);
    const button = await screen.findByRole("switch", { name: "Save my chats" }, slow);
    expect(button).toBeChecked();
    await userEvent.click(button);
    await waitFor(() => expect(button).not.toBeChecked());
    expect(nav().getByText(/New chats are not being saved/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Delete all my chats" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("All your chats are deleted.")).toBeInTheDocument();
    expect(nav().queryByRole("button", { name: /^DEMO/ })).toBeNull();
  });
});

describe("the line at the box for a pasted message", () => {
  const SAVED = "Saved in your chats. CRUX may learn from messages like this, with names and numbers removed.";
  const NOT = "CRUX does not store this text. Leave out names and phone numbers.";
  it("tells someone signed out that the text is not stored", () => {
    render(<AskChat typedQuestions initial={initial} />);
    expect(screen.getByText(NOT)).toBeInTheDocument();
  });
  it("tells someone whose chats are saved what becomes of it, and promises nothing before that is known", async () => {
    service.signedIn("user_a");
    render(<AskChat typedQuestions initial={initial} />);
    expect(screen.getByText("Leave out names and phone numbers.")).toBeInTheDocument();
    expect(await screen.findByText(SAVED, undefined, slow)).toBeInTheDocument();
    await act(async () => { await chatStore("user_a")!.setSaving(false); });
    expect(screen.getByText(NOT)).toBeInTheDocument();
  });
});
