import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ABOUT_KEYS, aboutStore, needFrom, QUESTIONS, readAbout } from "@/lib/ask/about-me";
import { chatStore } from "@/lib/ask/chats";
import { reloadStores } from "@/lib/ask/kept-account";
import { needChoice } from "@/lib/ask/starts";
import { resetVisit } from "@/lib/ask/visit";
import { en } from "@/lib/ask/words/en";
import { gu } from "@/lib/ask/words/gu";
import { createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { service } from "@/test/clerk";
import { createAbout } from "../../../scripts/preview/about.mjs";
import AskChat from "./AskChat";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

type Server = (request: { method: string; path: string; token: string | null; body: unknown }) => { status: number; body: Record<string, unknown> };
let server: Server;
let calls: { method: string; path: string; body: unknown }[];
let down: boolean;
const slow = { timeout: 5000 };
const puts = () => calls.filter(({ method }) => method === "PUT").map(({ body }) => body);
const stored = (token: string) => server({ method: "GET", path: "", token, body: null }).body;
const questions = () => screen.findByRole("dialog", { name: "Who is this home for?" }, slow);
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const open = (view?: "settings") => render(<AskChat typedQuestions initialView={view} />);

beforeEach(() => {
  calls = []; down = false;
  server = (createAbout as unknown as (notes: (token: string) => object[]) => Server)((token) => (token === "user_a" ? [{ type: "must_have", text: "DEMO covered parking", at: "2026-12-20T00:00:00Z", project: { id: "1", name: "DEMO Heights", available: true } }] : []));
  provider = createFg1DataProvider({ fixtureMode: false, api: {
    getIndex: async () => createMockPublicIndex([createMockIndexRow({ id: "1", n: "DEMO Heights", t: [] })]), getGrade: async () => { throw new Error("unused"); },
    getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
  } });
  aboutStore(null); chatStore(null);
  sessionStorage.clear(); localStorage.clear(); needChoice.set(null); reloadStores(); resetVisit(); service.reset();
  window.history.replaceState({}, "", "/ask");
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit = {}) => {
    const { pathname } = new URL(String(input), "http://crux.test");
    if (!pathname.startsWith("/api/crux/about-me")) return new Response("{}", { status: 503 });
    const call = { method: init.method ?? "GET", path: pathname.slice("/api/crux/about-me".length), body: init.body ? JSON.parse(String(init.body)) as unknown : null };
    calls.push(call);
    if (down) return Response.json({ error: { code: "ABOUT_UNAVAILABLE" } }, { status: 503 });
    const { status, body } = server({ ...call, token: new Headers(init.headers).get("authorization")?.replace("Bearer ", "") ?? null });
    return Response.json(body, { status });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

describe("the five questions", () => {
  it("open by themselves after someone makes an account, one tap each, and go to the account together", async () => {
    service.signedIn("new_1");
    open();
    const dialog = within(await questions());
    expect(dialog.getByText("Question 1 of 5")).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Skip all" })).toBeInTheDocument();
    await press("Family with children");
    expect(screen.getByRole("heading", { name: "If the home came a year late, what would hurt most?" })).toHaveFocus();
    await press("Back");
    expect(screen.getByRole("button", { name: "Family with children" })).toHaveAttribute("aria-pressed", "true");
    await press("Next");
    await press("Skip");
    // Two at most: the oldest gives way.
    await press("Unclear papers"); await press("Hidden costs"); await press("The area");
    await press("Next");
    await press("Visited some");
    const share = screen.getByRole("checkbox", { name: /Also use my answers and home wishes, without my name/ });
    expect(share).not.toBeChecked();
    expect(screen.getByText(/They never change a grade or hide a finding/)).toBeInTheDocument();
    await press("70 lakh");
    expect(puts()).toEqual([]);
    await press("Done");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /What do you want/ })).toBeNull());
    expect(puts()).toEqual([{ about: { who_for: "family", walk_away: ["hidden_costs", "area"], stage: "visited", budget: "70l" }, seen: true }]);
    expect(stored("new_1")).toMatchObject({ seen: true, share_ok: false, about: { late_hurts: null } });
    expect(screen.getByText("Saved. CRUX will start with what matters to you.")).toBeInTheDocument();
    expect(needChoice.get()).toBe("living");
  });

  it("are skipped in one tap, and never asked again", async () => {
    service.signedIn("new_1");
    const view = open();
    await questions();
    await press("Skip all");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(stored("new_1")).toMatchObject({ seen: true, about: { who_for: null } }));
    view.unmount(); aboutStore(null);
    open();
    await waitFor(() => expect(calls.at(-1)?.method).toBe("GET"), slow);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    expect(screen.queryByText("Five taps help CRUX start with what matters to you.")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keep what was tapped when the rest is skipped, and say so when it could not be saved", async () => {
    service.signedIn("new_1");
    open();
    await questions();
    await press("An investment");
    down = true;
    await press("Skip the rest");
    expect(await screen.findByRole("alert")).toHaveTextContent("That could not be saved. Please try again.");
    down = false;
    await press("Skip the rest");
    await waitFor(() => expect(stored("new_1")).toMatchObject({ seen: true, share_ok: false, about: { who_for: "invest" } }));
  });

  it("send the box only when it was ticked", async () => {
    service.signedIn("new_1");
    open();
    await questions();
    for (let step = 0; step < 4; step += 1) await press("Skip");
    await userEvent.click(screen.getByRole("checkbox"));
    await press("Done");
    await waitFor(() => expect(stored("new_1")).toMatchObject({ share_ok: true, seen: true }));
  });

  it("are one small line for someone who already had an account, seen once on every device", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    service.signedIn("user_b");
    open();
    expect(await screen.findByText("Five taps help CRUX start with what matters to you.", {}, slow)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(puts()).toEqual([]);
    await act(async () => { await vi.advanceTimersByTimeAsync(10_500); });
    expect(puts()).toEqual([{ seen: true }]);
    expect(screen.getByRole("button", { name: "Answer them" })).toBeInTheDocument();
  });

  it("are never there for someone signed out, or while the service does not have them", async () => {
    const view = open();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 50)); });
    expect(calls).toEqual([]);
    view.unmount();
    down = true;
    service.signedIn("new_1");
    open();
    await waitFor(() => expect(calls.length).toBe(1), slow);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText(/Five taps/)).toBeNull();
  });
});

describe("what CRUX knows about you, in Settings", () => {
  const part = async () => within(await screen.findByRole("region", { name: "What CRUX knows about you" }, slow));

  it("shows every answer and note, changes one, deletes one, and deletes all after asking", async () => {
    server({ method: "PUT", path: "", token: "user_a", body: { about: { stage: "looking", walk_away: ["papers", "area"] }, seen: true, share_ok: true } });
    service.signedIn("user_a");
    window.history.replaceState({}, "", "/ask/settings");
    open("settings");
    const about = await part();
    expect(about.getByText("Unclear papers, The area")).toBeInTheDocument();
    expect(about.getByText("DEMO covered parking")).toBeInTheDocument();
    await userEvent.click(about.getByRole("button", { name: "Change: Where I am today" }));
    await userEvent.click(within(screen.getByRole("dialog", { name: "Where are you today?" })).getByRole("button", { name: "Token paid" }));
    expect(await about.findByText("Token paid")).toBeInTheDocument();
    expect(puts()).toEqual([{ about: { stage: "token" } }]);
    await userEvent.click(about.getByRole("button", { name: "Delete: I would walk away for" }));
    await waitFor(() => expect(stored("user_a")).toMatchObject({ about: { walk_away: null, stage: "token" } }));
    await userEvent.click(about.getByRole("button", { name: "Delete: DEMO covered parking" }));
    await waitFor(() => expect(about.getByText("None yet.")).toBeInTheDocument());
    await userEvent.click(about.getByRole("button", { name: "Delete all of this" }));
    expect(stored("user_a")).toMatchObject({ about: { stage: "token" } });
    await userEvent.click(within(screen.getByRole("dialog", { name: "Delete all your answers and notes?" })).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(stored("user_a")).toMatchObject({ about: { stage: null }, share_ok: false, seen: true }));
    expect(about.queryByRole("button", { name: "Delete all of this" })).toBeNull();
  });

  it("says a wish as something wanted in the home, and a builder's words as not checked", async () => {
    server = (createAbout as unknown as (notes: () => object[]) => Server)(() => [
      { type: "home_wish", wish: "place_of_worship_nearby", place: "derasar", text: "wants a derasar nearby", at: "2026-12-20T00:00:00Z" },
      { type: "told_by_builder", text: "DEMO possession in June", at: "2026-12-19T00:00:00Z" },
    ]);
    service.signedIn("user_a");
    open("settings");
    const about = await part();
    expect(about.getByText("Wants a derasar nearby")).toBeInTheDocument();
    expect(about.getByText("A wish for the home, 20 Dec 2026")).toBeInTheDocument();
    expect(about.getByText("Told to you by a builder or broker, not checked, 19 Dec 2026")).toBeInTheDocument();
  });

  it("switches the memory off, says that what is stored stays, and stops ordering by it", async () => {
    server({ method: "PUT", path: "", token: "user_a", body: { about: { who_for: "invest" }, seen: true } });
    service.signedIn("user_a");
    open("settings");
    const about = await part();
    await waitFor(() => expect(needChoice.get()).toBe("investing"));
    await userEvent.click(about.getByRole("switch", { name: "Use this in my answers" }));
    expect(await about.findByText(/What is listed stays until you delete it/)).toBeInTheDocument();
    expect(about.getByText("An investment")).toBeInTheDocument();
    expect(needChoice.get()).toBeNull();
    down = true;
    await userEvent.click(about.getByRole("switch", { name: "Use this in my answers" }));
    expect(await about.findByRole("alert")).toBeInTheDocument();
    expect(about.getByRole("switch", { name: "Use this in my answers" })).toHaveAttribute("aria-checked", "false");
  });

  it("is gone from the page and from memory when the person signs out", async () => {
    service.signedIn("user_a");
    open("settings");
    await part();
    act(() => service.elsewhere(null));
    await waitFor(() => expect(document.body).not.toHaveTextContent("DEMO covered parking"));
    expect(needChoice.get()).toBeNull();
  });
});

describe("reading it", () => {
  it("has words for every choice in both languages, and drops a choice it does not know", () => {
    for (const words of [en, gu]) for (const key of ABOUT_KEYS) expect(Object.keys(words.about.questions[key].choices).sort()).toEqual([...QUESTIONS[key]].sort());
    const about = readAbout({ about: { who_for: "constructor", walk_away: ["papers", "x", "area", "quality"], stage: null }, seen: true, memory_on: true, notes: [{ id: "1", text: "DEMO", at: "2026-12-20T00:00:00Z", type: "gossip" }, { id: 2 }] });
    expect(about).toMatchObject({ answers: { who_for: [], walk_away: ["papers", "quality"], stage: [], budget: [] }, shareOk: false });
    expect(about?.notes).toHaveLength(1);
    expect(about?.notes[0]).toMatchObject({ text: "DEMO", kind: null, wish: null });
    expect(readAbout({ error: {} })).toBeNull();
  });

  it("puts someone close to paying before everything else", () => {
    const read = (about: object, memory_on = true) => needFrom(readAbout({ about, seen: true, memory_on, share_ok: false, notes: [] }));
    expect(read({ who_for: "invest", stage: "token" })).toBe("booking_soon");
    expect(read({ who_for: "rent_out", stage: "visited" })).toBe("renting");
    expect(read({ who_for: "parents" })).toBe("living");
    expect(read({ budget: "40l" })).toBeNull();
    expect(read({ stage: "token" }, false)).toBeNull();
  });
});
