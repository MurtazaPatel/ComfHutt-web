import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { PublicApiError } from "@/lib/fg1/api";
import { createFg1DataProvider, type Fg1ReadApi } from "@/lib/fg1/provider";
import type { GradePayload } from "@/lib/fg1/types";
import AskChat from "./AskChat";

vi.mock("@clerk/nextjs", () => ({ useAuth: () => ({ isSignedIn: false }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({
  ...(await original<typeof import("@/lib/fg1/provider")>()),
  getFg1DataProvider: () => provider,
}));

const demo = (id: string, name: string, over: Partial<GradePayload> = {}) => {
  const base = createMockGradePayload();
  return createMockGradeResponse({ ...over, project: { ...base.project, project_id: id, name } });
};
const none = {
  public_status: "not_graded_yet", display_mode: "not_graded", grade_letter: null, not_graded_reason: "DEMO ONLY: complaint search not complete.",
  overall: { band: null, score: null, output_level: "partial", summary: "DEMO ONLY", confidence: 0 },
} as const;
const GRADES: Record<string, ReturnType<typeof demo>> = {
  "1": demo("1", "DEMO Heights Phase 1"),
  "2": demo("2", "DEMO Heights Phase 2"),
  "3": demo("3", "DEMO Garden", { grade_letter: "A", overall: { band: "A", score: 80, output_level: "full", summary: "DEMO ONLY", confidence: 0.8 } }),
  "4": demo("4", "DEMO Lake", none),
};
const rows = [
  ...Object.values(GRADES).map(({ payload }) => createMockIndexRow({ id: payload.project.project_id, n: payload.project.name, g: payload.grade_letter, m: payload.display_mode, t: [] })),
  createMockIndexRow({ id: "5", n: "DEMO Unlisted", g: null, m: "not_graded", t: [] }),
  createMockIndexRow({ id: "6", n: "DEMO Absent", g: null, m: "not_graded", t: [] }),
];

let down = false;
const api: Fg1ReadApi = {
  getIndex: async () => { if (down) throw new Error("down"); return createMockPublicIndex(rows); },
  getGrade: async (id) => {
    if (down) throw new Error("down");
    const grade = GRADES[id];
    if (!grade) throw new PublicApiError("not_found", "x", { status: 404, retryable: false });
    return grade;
  },
  getStats: async () => { throw new Error("unused"); },
  getCityCounts: async () => [],
};

const box = () => screen.getByRole("textbox", { name: /Type a|Ask a/ });
async function say(text: string) {
  await userEvent.type(box(), `${text}{Enter}`);
}

beforeEach(() => {
  down = false;
  provider = createFg1DataProvider({ api, fixtureMode: false });
  window.history.replaceState({}, "", "/");
});

describe("the chat", () => {
  it("asks which phase, grades the pick without sign-in and keeps the address in step", async () => {
    render(<AskChat><p>Below the fold</p></AskChat>);
    expect(screen.getByText("Below the fold")).toBeVisible();
    await say("demo heights");
    expect(await screen.findByText("2 projects match “demo heights”. Which one?")).toBeInTheDocument();
    expect(screen.getByText("Below the fold")).not.toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /Phase 1/ }));
    expect(await screen.findByTestId("grade-letter", {}, { timeout: 3000 })).toHaveTextContent(/^B\+$/);
    expect(window.location.pathname).toBe("/p/1");
  });

  it("grades a second project in the same chat and folds the first", async () => {
    render(<AskChat initial={{ projectId: "1", result: { kind: "graded", payload: GRADES["1"]!.payload } }} />);
    expect(screen.getByTestId("grade-letter")).toHaveTextContent("B+");
    await say("demo garden");
    await waitFor(() => expect(screen.getByTestId("grade-letter")).toHaveTextContent(/^A$/), { timeout: 3000 });
    const first = screen.getByRole("button", { name: /DEMO Heights Phase 1.*Grade B\+/ });
    await userEvent.click(first);
    expect(screen.getByTestId("grade-letter")).toHaveTextContent("B+");
    // Questions follow the open project.
    await userEvent.click(within(screen.getByRole("group", { name: /DEMO Heights Phase 1/ })).getByRole("button", { name: "Why this grade?" }));
    expect(screen.getAllByText(/DEMO Heights Phase 1 has a stored grade of B\+/).length).toBeGreaterThan(0);
  });

  it("states why a project has no grade, offers notify and never shows a letter", async () => {
    render(<AskChat />);
    await say("demo lake");
    expect(await screen.findByText("DEMO ONLY: complaint search not complete.")).toBeInTheDocument();
    expect(screen.queryByTestId("grade-letter")).toBeNull();
    expect(screen.getByRole("button", { name: "Save notify request" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Why this grade?" })).toBeNull();
  });

  it("handles two uncovered projects in a row without calling the service offline", async () => {
    render(<AskChat />);
    await say("demo unlisted");
    expect(await screen.findByRole("heading", { name: "Not in our records yet" })).toBeInTheDocument();
    await say("demo absent");
    await waitFor(() => expect(screen.getByRole("button", { name: /DEMO Unlisted/ })).toBeInTheDocument());
    expect(await screen.findByRole("heading", { name: "Not in our records yet" })).toBeInTheDocument();
    await say("demo garden");
    expect(await screen.findByTestId("grade-letter", {}, { timeout: 3000 })).toHaveTextContent(/^A$/);
  });

  it.each([false, true])("points a typed question to the suggested ones (typed switch: %s)", async (typed) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<AskChat typedQuestions={typed} initial={{ projectId: "1", result: { kind: "graded", payload: GRADES["1"]!.payload } }} />);
    await say("Should I buy here?");
    expect(screen.getByText(/CRUX doesn’t tell you whether to buy/)).toBeInTheDocument();
    expect(screen.getByText(/Tap one of the questions below/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("renders what the buyer types as text", async () => {
    const { container } = render(<AskChat />);
    fireEvent.change(box(), { target: { value: "<img src=x onerror=alert(1)>" } });
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(await screen.findByText(/is not in the Ahmedabad catalog yet/)).toBeInTheDocument();
    expect(container.querySelector("img[src='x']")).toBeNull();
    expect(screen.getAllByText(/<img src=x onerror=alert\(1\)>/).length).toBeGreaterThan(0);
  });

  it("says the service is down, guesses nothing, and recovers on retry", async () => {
    down = true;
    render(<AskChat />);
    await say("demo garden");
    expect(await screen.findByText(/No grade has been guessed/)).toBeInTheDocument();
    down = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTestId("grade-letter", {}, { timeout: 3000 })).toHaveTextContent(/^A$/);
  });

  it("stops a slow lookup and drops the late result", async () => {
    let release = () => {};
    const slow: Fg1ReadApi = { ...api, getGrade: (id) => new Promise((resolve) => { release = () => resolve(GRADES[id]!); }) };
    provider = createFg1DataProvider({ api: slow, fixtureMode: false });
    render(<AskChat />);
    await say("demo garden");
    await screen.findByText(/Finding the stored checks for DEMO Garden…/, { selector: "p.flex" });
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));
    await act(async () => release());
    expect(screen.getByText("Stopped. Nothing was graded.")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  it("keeps the chat out of browser storage", async () => {
    render(<AskChat />);
    await say("a private question?");
    expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain("private question");
    expect(JSON.stringify(window.history.state)).not.toContain("private question");
  });

  it("adds a line on Shift+Enter and announces replies", async () => {
    render(<AskChat />);
    await userEvent.type(box(), "one{Shift>}{Enter}{/Shift}two");
    expect(box()).toHaveValue("one\ntwo");
    await userEvent.clear(box());
    await say("demo heights");
    expect(await screen.findByText("2 projects found. Choose one.")).toHaveAttribute("aria-live", "polite");
  });
});
