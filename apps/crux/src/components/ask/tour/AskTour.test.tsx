import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { handOff } from "@/lib/ask/handoff";
import { reloadStores } from "@/lib/ask/kept-account";
import { forgetTour, markTourSeen, tourSeen } from "@/lib/ask/tour";
import { resetVisit } from "@/lib/ask/visit";
import { service } from "@/test/clerk";
import AskChat from "../AskChat";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({
  ...(await original<typeof import("@/lib/fg1/provider")>()),
  getFg1DataProvider: () => provider,
}));

const base = createMockGradePayload();
const rows = LAUNCH_PROJECTS.map(({ id }) => createMockIndexRow({ id, n: `DEMO ${id}`, g: "B+", m: "lettered", t: [] }));
const card = () => screen.findByRole("dialog", { name: /How to use CRUX|CRUX કેવી રીતે/ }, { timeout: 5000 });
const quiet = () => new Promise((resolve) => setTimeout(resolve, 1400));
/** Two taps close together count as one, so each step is given its moment. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 420));

beforeEach(() => {
  provider = createFg1DataProvider({
    fixtureMode: false,
    api: {
      getIndex: async () => createMockPublicIndex(rows),
      getGrade: async (id) => createMockGradeResponse({ project: { ...base.project, project_id: id, name: `DEMO ${id}` } }),
      getStats: async () => { throw new Error("unused"); },
      getCityCounts: async () => [],
    },
  });
  window.sessionStorage.clear();
  window.localStorage.clear();
  document.cookie = "crux-lang=; Max-Age=0; Path=/";
  // jsdom lays nothing out. What is on the page counts as visible here.
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  reloadStores();
  resetVisit();
  forgetTour();
  service.reset();
  window.history.replaceState({}, "", "/ask");
});

describe("AskTour", () => {
  it("asks the language once, turns the chat to Gujarati and goes on", async () => {
    render(<AskChat />);
    await card();
    await settle();
    fireEvent.click(within(await card()).getByRole("button", { name: "ગુજરાતી" }));
    expect(await screen.findByRole("heading", { name: "આ પ્રોજેક્ટ પર ટૅપ કરો" })).toBeInTheDocument();
    expect(document.cookie).toContain("crux-lang=gu");
  });

  it("does not ask when the language is already chosen", async () => {
    document.cookie = "crux-lang=en; Path=/";
    render(<AskChat />);
    await card();
    expect(screen.getByRole("button", { name: "Show me" })).toBeInTheDocument();
  });

  it("goes from the real project to its real grade", async () => {
    document.cookie = "crux-lang=en; Path=/";
    render(<AskChat />);
    await card();
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Show me" }));
    await screen.findByRole("heading", { name: "Tap this project" });
    fireEvent.click(document.querySelector("[data-tour='project']")!);
    expect(await screen.findByRole("heading", { name: "This letter is the grade" }, { timeout: 15_000 })).toBeInTheDocument();
  });

  it("knows its width before it measures its height", async () => {
    // Text in a card without a width is one word a line, and the card would open as tall as the screen.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function height(this: HTMLElement) {
      return (this.closest(".tour-card") as HTMLElement | null)?.style.width ? 120 : 2000;
    });
    render(<AskChat />);
    expect((await card()).style.height).toBe("242px");
  });

  it("closes with Escape and does not come back", async () => {
    const page = render(<AskChat />);
    await card();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(document.querySelector(".tour")).toBeNull());
    expect(tourSeen()).toBe(true);
    page.unmount();
    render(<AskChat />);
    await quiet();
    expect(document.querySelector(".tour")).toBeNull();
  });

  it("comes back when asked for, without the language question", async () => {
    markTourSeen();
    render(<AskChat />);
    fireEvent.click((await screen.findAllByRole("button", { name: "How to use CRUX" })).at(-1)!);
    expect(await screen.findByRole("heading", { name: "Tap this project" })).toBeInTheDocument();
    expect(document.querySelector(".tour")).not.toHaveTextContent("ગુજરાતી");
  });

  it("stays away from someone who arrives with a question or has begun to type", async () => {
    handOff({ text: "DEMO" });
    const first = render(<AskChat />);
    await quiet();
    expect(document.querySelector(".tour")).toBeNull();
    first.unmount();
    window.history.replaceState({}, "", "/ask");
    handOff({ claim: true });
    const second = render(<AskChat typedQuestions />);
    await quiet();
    expect(document.querySelector(".tour")).toBeNull();
    second.unmount();
    render(<AskChat />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Go" } });
    await quiet();
    expect(document.querySelector(".tour")).toBeNull();
    expect(tourSeen()).toBe(false);
  });
});
