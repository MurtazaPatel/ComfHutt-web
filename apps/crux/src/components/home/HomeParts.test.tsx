import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AskChat from "@/components/ask/AskChat";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { accountStore, reloadStores } from "@/lib/ask/kept-account";
import { lastVisitsFor } from "@/lib/ask/last-visit";
import { resetVisit } from "@/lib/ask/visit";
import { PublicApiError } from "@/lib/fg1/api";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import type { GradePayload } from "@/lib/fg1/types";
import { service } from "@/test/clerk";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

const base = createMockGradePayload();
const make = (id: string, name: string, built = 70): GradePayload => ({
  ...base, project: { ...base.project, project_id: id, name, rera_completion_date: "2029-04-30" }, records_checked_at: "2026-12-20T06:00:00.000Z",
  grading_steps: [{ check_id: "D", label: "DEMO", finding: `${built}% built, 28 months left to the RERA date`, status: "ok" }],
});
const ref = (id: string, name: string) => ({ id, name, builder: "DEMO", area: "DEMO" });
const main = () => within(screen.getByRole("main"));
let grades: Record<string, GradePayload>;
let hidden: Set<string>;
const fresh = () => createFg1DataProvider({ fixtureMode: false, api: {
  getIndex: async () => createMockPublicIndex(Object.values(grades).map((payload) => createMockIndexRow({ id: payload.project.project_id, n: payload.project.name, t: [] }))),
  getGrade: async (id: string) => {
    if (hidden.has(id)) throw new PublicApiError("not_found", "hidden", { retryable: true } as never);
    return createMockGradeResponse(grades[id]!);
  },
  getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
} });
const visitedOn3Dec = () => {
  vi.useFakeTimers({ now: new Date("2026-12-03T08:00:00Z"), toFake: ["Date"] });
  lastVisitsFor(null).remember(grades["1"]!);
  vi.useRealTimers();
};
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 80)); });

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  reloadStores();
  resetVisit();
  service.reset();
  hidden = new Set();
  grades = { "1": make("1", "DEMO One"), "2": make("2", "DEMO Two") };
  provider = fresh();
  window.history.replaceState({}, "", "/ask");
});

describe("what someone comes back to, on the chat home", () => {
  it("is not in the page the server sends, and changes nothing for a new visitor", async () => {
    visitedOn3Dec();
    expect(renderToString(<ChatEnglish typedQuestions />)).not.toContain("DEMO One");
    lastVisitsFor(null).forget();
    render(<AskChat typedQuestions />);
    await settle();
    expect(screen.queryByRole("heading", { name: /Continue with|Your shortlist|Still to ask|What changed/ })).toBeNull();
  });

  it("goes on with the last project for someone signed out, says what is different with both dates, and can be forgotten", async () => {
    visitedOn3Dec();
    grades["1"] = make("1", "DEMO One", 73);
    render(<AskChat typedQuestions />);
    expect(await main().findByRole("heading", { name: "Continue with DEMO One" })).toBeInTheDocument();
    expect(main().getByText("Since your visit on 3 Dec 2026")).toBeInTheDocument();
    expect(main().getByText("Built, as the builder filed: 70%, now 73%")).toBeInTheDocument();
    expect(main().getByText("Records read 20 Dec 2026")).toBeInTheDocument();
    await userEvent.click(main().getByRole("button", { name: "Forget this" }));
    expect(main().queryByRole("heading", { name: /Continue with/ })).toBeNull();
    expect(Object.keys(localStorage).filter((key) => key.startsWith("crux-last"))).toEqual([]);
  });

  it("says when the records were read if nothing changed, and drops a project that is hidden", async () => {
    visitedOn3Dec();
    const { unmount } = render(<AskChat typedQuestions />);
    expect(await main().findByText("Nothing has changed since your visit on 3 Dec 2026. Records read 20 Dec 2026.")).toBeInTheDocument();
    unmount();
    hidden.add("1");
    provider = fresh();
    render(<AskChat typedQuestions />);
    await settle();
    expect(screen.queryByRole("heading", { name: /Continue with/ })).toBeNull();
  });

  it("never repeats a letter that was taken back", async () => {
    visitedOn3Dec();
    grades["1"] = { ...grades["1"]!, display_mode: "not_graded", public_status: "not_graded_yet", grade_letter: null, not_graded_reason: "DEMO reason" };
    render(<AskChat typedQuestions />);
    expect(await main().findByText("There is no letter grade for it at the moment.")).toBeInTheDocument();
    expect(screen.getByRole("main").textContent).not.toMatch(/B\+/);
  });

  it("compares the shortlist and ticks a question in place, which stays ticked in the checklist", async () => {
    await accountStore("user_a").save([ref("1", "DEMO One"), ref("2", "DEMO Two")]);
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    expect(await main().findByRole("heading", { name: "Your shortlist" }, { timeout: 5000 })).toBeInTheDocument();
    expect(main().getAllByText("30 Apr 2029")).toHaveLength(2);
    expect(main().getAllByText("70%")).toHaveLength(2);
    const box = main().getAllByRole("checkbox")[0]!;
    await userEvent.click(box);
    expect(box).toBeChecked();
    const lists = Object.values(accountStore("user_a").get().checklists);
    expect(lists).toHaveLength(1);
    expect(lists[0]!.items.filter((item) => item.done)).toHaveLength(1);
    await userEvent.click(main().getByRole("button", { name: "Compare" }));
    expect(window.location.pathname).toBe("/ask/compare");
  });

  it("empties at once when another tab changes account or signs out", async () => {
    await accountStore("user_a").save([ref("1", "DEMO One")]);
    lastVisitsFor("user_a").remember(grades["1"]!);
    service.signedIn("user_a");
    render(<AskChat typedQuestions />);
    expect(await main().findByRole("heading", { name: "Continue with DEMO One" }, { timeout: 5000 })).toBeInTheDocument();
    const mine = /Continue with|Your shortlist|Still to ask/;
    act(() => service.elsewhere("user_b"));
    expect(main().queryByRole("heading", { name: mine })).toBeNull();
    await settle();
    expect(main().queryByRole("heading", { name: mine })).toBeNull();
    act(() => service.elsewhere(null));
    await settle();
    expect(main().queryByRole("heading", { name: mine })).toBeNull();
  });

  it("shows on an opened project what is different, and then remembers the new record", async () => {
    visitedOn3Dec();
    const now = make("1", "DEMO One", 73);
    grades["1"] = now;
    window.history.replaceState({}, "", "/p/1");
    render(<AskChat typedQuestions initial={{ projectId: "1", result: { kind: "graded", payload: now } }} />);
    expect(await screen.findByText("Built, as the builder filed: 70%, now 73%")).toBeInTheDocument();
    expect(lastVisitsFor(null).get()[0]!.progressPct).toBe(73);
  });
});
