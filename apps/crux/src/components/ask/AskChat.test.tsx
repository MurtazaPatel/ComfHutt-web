import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { PublicApiError } from "@/lib/fg1/api";
import { createFg1DataProvider, type Fg1ReadApi } from "@/lib/fg1/provider";
import { trackEvent } from "@/lib/fg1/analytics";
import type { GradePayload } from "@/lib/fg1/types";
import { handOff } from "@/lib/ask/handoff";
import { accountStore, reloadStores } from "@/lib/ask/kept-account";
import { peekPending } from "@/lib/ask/pending";
import { resetVisit } from "@/lib/ask/visit";
import { service } from "@/test/clerk";
import AskChat, { homeChips } from "./AskChat";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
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
  "4": demo("4", "DEMO Lake", { ...none, checks: createMockGradePayload().checks.map((check) => ({ ...check, state: "not_assessed", score: null })) }),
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
  window.sessionStorage.clear();
  window.localStorage.clear();
  reloadStores();
  resetVisit();
  service.reset();
  window.history.replaceState({}, "", "/ask");
});

/** The grade is there once it can be reached: while it is still being read, it is laid out but shut off. */
const landed = (letter: RegExp) => waitFor(() => {
  const shown = screen.getByTestId("grade-letter");
  expect(shown).toHaveTextContent(letter);
  expect(shown.closest("[inert]")).toBeNull();
}, { timeout: 4000 });

/** The times one kind of action was sent to our own count. */
const counted = (name: string) => vi.mocked(trackEvent).mock.calls.filter(([event]) => event === name);

describe("the chat", () => {
  it("asks which phase, grades the pick without sign-in and keeps the address in step", async () => {
    render(<AskChat />);
    await say("demo heights");
    expect(await screen.findByText("2 projects match “demo heights”. Which one?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Phase 1/ }));
    await landed(/^B\+$/);
    expect(window.location.pathname).toBe("/p/1");
  });

  it("grades a second project in the same chat and folds the first", async () => {
    render(<AskChat initial={{ projectId: "1", result: { kind: "graded", payload: GRADES["1"]!.payload } }} />);
    expect(screen.getByTestId("grade-letter")).toHaveTextContent("B+");
    await say("demo garden");
    await landed(/^A$/);
    const first = within(screen.getByRole("main")).getByRole("button", { name: /DEMO Heights Phase 1.*Grade B\+/ });
    await userEvent.click(first);
    expect(screen.getByTestId("grading-moment")).toBeInTheDocument();
    await landed(/^B\+$/);
    // Questions follow the open project.
    await userEvent.click(within(screen.getByRole("group", { name: /about DEMO Heights Phase 1/i })).getByRole("button", { name: "Why this grade?" }));
    expect(screen.getAllByText(/DEMO Heights Phase 1 has a stored grade of B\+/).length).toBeGreaterThan(0);
  });

  it("plays the steps on every press of a project, also the one already open, and counts it as viewed once", async () => {
    vi.mocked(trackEvent).mockClear();
    const { container } = render(<AskChat />);
    await say("demo garden");
    await landed(/^A$/);
    const again = () => within(container.querySelector("aside")!).getByRole("button", { name: /DEMO Garden/ });
    for (let press = 0; press < 2; press += 1) {
      await userEvent.click(again());
      expect(screen.getByTestId("grading-moment")).toHaveAttribute("data-phase", "playing");
      expect(screen.getByTestId("grade-letter").closest("[inert]")).not.toBeNull();
      await landed(/^A$/);
    }
    const events = vi.mocked(trackEvent).mock.calls.map(([name]) => name);
    expect(events.filter((name) => name === "animation_completed")).toHaveLength(3);
    expect(events.filter((name) => name === "grade_viewed")).toHaveLength(1);
  }, 15_000);

  it("does not play for a shared link", async () => {
    render(<AskChat initial={{ projectId: "1", result: { kind: "graded", payload: GRADES["1"]!.payload } }} />);
    expect(screen.queryByTestId("grading-moment")).toBeNull();
    expect(screen.getByTestId("grade-letter").closest("[inert]")).toBeNull();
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
    await landed(/^A$/);
  });

  it("points a typed question to the suggested ones while typed questions are off", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<AskChat initial={{ projectId: "1", result: { kind: "graded", payload: GRADES["1"]!.payload } }} />);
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
    await landed(/^A$/);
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
    expect(window.location.pathname).toBe("/ask");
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

describe("the journey around the chat", () => {
  const initial = { projectId: "1", result: { kind: "graded" as const, payload: GRADES["1"]!.payload } };
  const openSecond = async () => {
    await say("demo garden");
    await landed(/^A$/);
  };
  const ref = (id: string) => ({ id, name: GRADES[id]!.payload.project.name, builder: null, area: null });

  it("suggests the launch projects first, by name only, and only those in the live index", () => {
    const launch = [
      createMockIndexRow({ id: "19180", n: "DEMO full registered name", g: null, m: "not_graded" }),
      createMockIndexRow({ id: "13413", n: "DEMO other name", g: "B", m: "lettered" }),
    ];
    const names = (list: typeof rows) => homeChips(list, 0).map((chip) => ("row" in chip ? chip.label : null));
    expect(names([...rows, ...launch]).slice(0, 2)).toEqual(["Gharana", "The Grand Serenity"]);
    expect(names(rows)).not.toContain("Gharana");
  });

  it("takes what was typed on the landing page and answers it", async () => {
    handOff({ text: "demo garden", top: 100 });
    render(<AskChat />);
    await landed(/^A$/);
    expect(window.location.pathname).toBe("/p/3");
  });

  it("shows the whole result signed out, and asks for sign-in only when Save is tapped", async () => {
    render(<AskChat initial={initial} />);
    expect(screen.getByTestId("grade-letter")).toHaveTextContent("B+");
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /^Save/ }));
    const prompt = screen.getByRole("dialog");
    expect(prompt).toHaveTextContent("Sign in to save DEMO Heights Phase 1");
    expect(within(prompt).getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/signin?return_to=%2Fp%2F1");
    expect(peekPending()?.action).toBe("save");
    await userEvent.click(within(prompt).getByRole("button", { name: "Not now" }));
    expect(peekPending()).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("grade-letter")).toHaveTextContent("B+");
  });

  it("finishes the tapped save after signing in, once", async () => {
    vi.mocked(trackEvent).mockClear();
    const view = render(<AskChat initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: /^Save/ }));
    view.unmount();
    service.signedIn("user_demo");
    const back = render(<AskChat initial={initial} />);
    expect(await screen.findByText("Saved DEMO Heights Phase 1 on this device. It will be sent to your account.", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(accountStore("user_demo").get().projects.map((project) => project.id)).toEqual(["1"]);
    expect(accountStore("someone_else").get().projects).toEqual([]);
    expect(counted("project_saved")).toEqual([["project_saved", { project_id: "1" }]]);
    back.unmount();
    render(<AskChat initial={initial} />);
    expect(screen.queryByText("Saved DEMO Heights Phase 1 on this device. It will be sent to your account.")).toBeNull();
  });

  it("suggests signing in once, after the second project, and never again once dismissed", async () => {
    render(<AskChat initial={initial} />);
    expect(screen.queryByText(/You’ve checked/)).toBeNull();
    await openSecond();
    const note = await screen.findByRole("note");
    expect(note).toHaveTextContent("You’ve checked 2 projects. Sign in to compare them");
    await userEvent.click(within(note).getByRole("button", { name: "Dismiss" }));
    await say("demo lake");
    expect(await screen.findByText("DEMO ONLY: complaint search not complete.")).toBeInTheDocument();
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("does not suggest signing in to someone already signed in", async () => {
    service.signedIn("user_demo");
    render(<AskChat initial={initial} />);
    await openSecond();
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.getByRole("button", { name: "Compare with DEMO Heights Phase 1" })).toBeInTheDocument();
  });

  it("compares saved projects, says which are not scored and names no winner", async () => {
    service.signedIn("user_demo");
    await accountStore("user_demo").save([ref("1"), ref("4")]);
    vi.mocked(trackEvent).mockClear();
    render(<AskChat initialView="compare" />);
    const table = await screen.findByRole("table");
    await waitFor(() => expect(within(table).getAllByRole("columnheader")).toHaveLength(3));
    expect(within(table).getAllByText("Not scored").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("Not graded yet")).toHaveLength(2); // the result, and the day it was graded
    expect(screen.queryByText(/\bbest\b|recommended/i)).toBeNull();
    expect(counted("compare_opened")).toHaveLength(1);
  });

  it("keeps ticks and notes on a checklist, and shows the progress", async () => {
    vi.mocked(trackEvent).mockClear();
    service.signedIn("user_demo");
    render(<AskChat initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: /^Checklist/ }));
    expect(await screen.findByRole("heading", { name: "My checklist" })).toBeInTheDocument();
    const [box1] = await screen.findAllByRole("checkbox");
    expect(counted("checklist_used")).toEqual([]); // looked at, not used
    await userEvent.click(box1!);
    expect(await screen.findByText(/^1 of \d+ done$/)).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /^Add a note/ })[0]!);
    await userEvent.type(screen.getByRole("textbox", { name: /^Note for/ }), "Will email it");
    const [kept] = accountStore("user_demo").get().checklists["1"]!.items;
    expect(kept).toMatchObject({ done: true, note: "Will email it" });
    expect(counted("checklist_used")).toEqual([["checklist_used", { project_id: "1" }]]);
  });

  it("explains a kept screen to someone signed out and leads back to it", () => {
    render(<AskChat initialView="saved" />);
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/signin?return_to=%2Fask%2Fsaved");
    expect(main.getByText(/never needs an account/)).toBeInTheDocument();
  });

  it("goes back from a kept screen to the same grade", async () => {
    service.signedIn("user_demo");
    window.history.replaceState({}, "", "/p/1");
    render(<AskChat initial={initial} />);
    await userEvent.click(await within(screen.getByRole("complementary")).findByRole("button", { name: /^Saved/ }, { timeout: 4000 }));
    expect(window.location.pathname).toBe("/ask/saved");
    act(() => window.history.back());
    expect(await screen.findByTestId("grade-letter")).toHaveTextContent("B+");
    expect(window.location.pathname).toBe("/p/1");
  });
});
