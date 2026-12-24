import { render, screen, waitFor, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProjectOpengraphImage from "@/app/p/[id]/opengraph-image";
import AskChat from "@/components/ask/AskChat";
import { SavedView, CompareView } from "@/components/ask/KeptViews";
import { ProjectPicker } from "@/components/ask/ProjectPicker";
import { buildAnswer } from "@/lib/ask/answers";
import { resetVisit } from "@/lib/ask/visit";
import { en } from "@/lib/ask/words/en";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "./factories";
import { createFg1DataProvider } from "./provider";
import type { GradePayload, PublicIndexRow } from "./types";

/** One stored record is put on every screen that shows a result, and each must say the same thing. */

vi.mock("@clerk/nextjs", () => ({ useAuth: () => ({ isLoaded: true, isSignedIn: false, userId: null }), useClerk: () => ({ signOut: vi.fn() }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
vi.mock("next/og", () => ({ ImageResponse: class { constructor(public element: ReactElement) {} } }));
const server = vi.hoisted(() => ({ result: null as unknown }));
vi.mock("@/lib/fg1-server", () => ({ fetchPublicGrade: async () => server.result }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

const base = createMockGradePayload();
// Late in the evening UTC: the next day in India. A screen that forgets this shows a different date.
const dates = { graded_at: "2026-11-20T19:00:00.000Z", records_checked_at: "2026-11-11T18:31:18.000Z" };
const project = { ...base.project, project_id: "71", name: "DEMO One Truth", rera_completion_date: "2029-04-30" };
const LETTERED: GradePayload = { ...base, ...dates, project };
const WITHOUT: GradePayload = {
  ...base, ...dates, project, public_status: "not_graded_yet", display_mode: "not_graded", grade_letter: null, not_graded_reason: "DEMO location record is missing.",
  overall: { ...base.overall, band: null, score: null }, checks: base.checks.map((check) => (check.check_id === "X" ? { ...check, state: "not_assessed", score: null } : check)),
};

const rowFor = (payload: GradePayload): PublicIndexRow => createMockIndexRow({
  id: "71", n: payload.project.name, g: payload.grade_letter, m: payload.display_mode, t: [], ga: payload.graded_at, ra: payload.records_checked_at,
});
const kept = { projects: [{ id: "71", name: project.name, builder: null, area: null, savedAt: "2026-11-21T00:00:00.000Z" }], checklists: {} };
const text = (node: HTMLElement) => (node.textContent ?? "").replace(/\s+/g, " ");

async function screens(payload: GradePayload): Promise<Record<string, string>> {
  const graded = payload.display_mode !== "not_graded";
  server.result = graded ? { kind: "graded", payload } : { kind: "not_graded", payload, reason: payload.not_graded_reason };
  provider = createFg1DataProvider({
    fixtureMode: false,
    api: { getIndex: async () => createMockPublicIndex([rowFor(payload)]), getGrade: async () => createMockGradeResponse(payload), getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [] },
  });
  const seen: Record<string, string> = {};
  const show = (name: string, element: ReactElement) => { const view = render(element); return { done: () => { seen[name] = text(view.container); view.unmount(); } }; };

  show("list", <ProjectPicker rows={[rowFor(payload)]} onPick={() => {}} />).done();
  const page = show("page", <AskChat typedQuestions initial={{ projectId: "71", result: server.result as never }} />);
  await waitFor(() => expect(within(screen.getByRole("complementary")).getByText(project.name)).toBeInTheDocument());
  page.done();
  const saved = show("saved", <SavedView kept={kept} onOpen={() => {}} onRemove={() => {}} onCompare={() => {}} onChecklist={() => {}} onCheck={() => {}} />);
  await waitFor(() => expect(document.body).toHaveTextContent(graded ? /Grade B\+/ : /Not graded yet/));
  saved.done();
  const compare = show("compare", <CompareView kept={kept} picked={["71"]} onPick={() => {}} onCheck={() => {}} />);
  await waitFor(() => expect(document.body).toHaveTextContent("Records read"));
  compare.done();
  const picture = await ProjectOpengraphImage({ params: Promise.resolve({ id: "71" }) }) as unknown as { element: ReactElement };
  show("picture", picture.element).done();
  return seen;
}

beforeEach(() => { window.sessionStorage.clear(); resetVisit(); window.history.replaceState({}, "", "/p/71"); });

describe("one stored record, every screen", () => {
  it("shows the same letter, scores and dates everywhere", async () => {
    const seen = await screens(LETTERED);
    for (const [name, words] of Object.entries(seen)) {
      expect(words, name).toContain("B+");
      expect(words, name).toContain(project.name);
      expect(words, name).not.toMatch(/Not graded yet|11 Nov 2026|20 Nov 2026/);
    }
    for (const name of ["list", "page", "compare", "picture"]) {
      expect(seen[name], name).toContain("21 Nov 2026"); // graded, in India
      expect(seen[name], name).toContain("12 Nov 2026"); // records read, in India
    }
    for (const name of ["page", "compare"]) expect(seen[name], name).toContain("30 Apr 2029");
    expect(buildAnswer("on_time", LETTERED, en).lead.text).toContain("30 Apr 2029");
  });

  it("says a project has no grade on every screen, with its reason and no letter or score for the whole", async () => {
    const seen = await screens(WITHOUT);
    for (const [name, words] of Object.entries(seen)) {
      expect(words, name).toContain("Not graded yet");
      expect(words, name).not.toMatch(/Grade [A-D]\b|B\+|Graded on 2|21 Nov 2026/);
    }
    for (const name of ["page", "compare"]) expect(seen[name], name).toContain("DEMO location record is missing.");
    for (const name of ["list", "page", "compare", "picture"]) expect(seen[name], name).toContain("12 Nov 2026");
  });

  it("replaces an old result in the list and the sidebar as soon as a fresh grade is read", async () => {
    await screens(LETTERED);
    const better = { ...LETTERED, grade_letter: "A" as const, overall: { ...LETTERED.overall, band: "A" as const } };
    provider = createFg1DataProvider({
      fixtureMode: false,
      // The list is a day old; the grade itself is new.
      api: { getIndex: async () => createMockPublicIndex([rowFor(LETTERED)]), getGrade: async () => createMockGradeResponse(better), getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [] },
    });
    render(<SavedView kept={kept} onOpen={() => {}} onRemove={() => {}} onCompare={() => {}} onChecklist={() => {}} onCheck={() => {}} />);
    expect(await screen.findByText(/Grade B\+/)).toBeInTheDocument();
    await provider.getGrade("71");
    expect(await screen.findByText(/Grade A$|Grade A,/)).toBeInTheDocument();
  });
});
