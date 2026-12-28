import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CGM21_CHECKS } from "@/content/cgm21";
import { createMockPublicIndex } from "@/lib/fg1/factories";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

/** In reading order: the finding, and the question where there is something to ask. */
const FOUND = {
  Price: ["In the fair range for projects nearby."],
  Construction: ["74% built, the builder told RERA."],
  Neighbourhood: ["Daily needs are close by, going by the map."],
  Paperwork: ["The main papers are with RERA."],
  Land: ["24 of the 64 flats can’t be built yet. Another plot of land must get its permission first.", "Ask: “Is my flat one of them?”"],
  Builder: ["RERA shows no other project in this firm’s name.", "Ask: “Which projects have you finished?”"],
  Courts: ["No confirmed case in the courts we have searched so far.", "Ask: “Can you list any cases in writing?”"],
};
const NAME = "Seven things the sample flat can’t show you.";

describe("the example on the home page", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(createMockPublicIndex()))));
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  const home = async () => (await import("@/app/page")).default;

  it("stands below the hero, before and after first, the report second and the buyer questions third, the first two marked as made up", async () => {
    const Home = await home();
    const { container } = render(<Home />);
    const pain = screen.getByRole("region", { name: "Find the problem before you pay." });
    const report = screen.getByRole("region", { name: NAME });
    const questions = screen.getByRole("region", { name: "Before you pay, ask this." });
    const sections = [...container.querySelectorAll("main > section")];
    expect(sections.slice(0, 5)).toEqual([container.querySelector("#hero"), pain, report, questions, container.querySelector("#how-it-works")]);
    expect(pain).toHaveTextContent("made-up example");
    expect(report).toHaveTextContent("Namuna Heights, a made-up example");
    expect(report).toHaveTextContent("Some courts are not searched yet. This is not a valuation.");
    expect(report).toHaveTextContent("Source: GujRERA filings, as of 30 September 2026");
  });

  it("is finished without scripts", async () => {
    const Home = await home();
    const html = renderToString(<Home />);
    expect(html).toContain('data-play="static"');
    expect(html).toContain("Not after you pay.");
  });

  it("shows all seven checks with their findings at once, in order, without scripts or a touch", async () => {
    const { default: ExampleReport } = await import("./ExampleReport");
    document.body.innerHTML = renderToStaticMarkup(<ExampleReport />);
    const report = screen.getByRole("region", { name: NAME });
    expect(Object.keys(FOUND).sort()).toEqual(CGM21_CHECKS.map((check) => check.plain).sort());
    const rooms = within(report).getAllByRole("listitem");
    expect(rooms.map((room) => within(room).getByRole("heading", { level: 3 }).textContent)).toEqual(Object.keys(FOUND).map((name, i) => `${i + 1}${name}`));
    Object.entries(FOUND).forEach(([name, lines], i) => {
      expect(within(rooms[i]).getByRole("heading", { name })).toBeVisible();
      for (const line of lines) expect(within(rooms[i]).getByText(line)).toBeVisible();
      expect(within(rooms[i]).queryAllByText(/^Ask: /)).toHaveLength(lines.length - 1);
    });
    expect(within(report).queryByRole("button")).not.toBeInTheDocument();
    document.body.innerHTML = "";
  });

  it("says what grey means and what the letter means, and keeps the drawing away from screen readers", async () => {
    const { default: ExampleReport } = await import("./ExampleReport");
    const { container } = render(<ExampleReport />);
    for (const words of ["White: good records", "Grey: ask the builder", "A good record, with a few things to ask about.", "CRUX grades go from A+ to D.", "RERA is the government office builders report to."]) expect(screen.getByText(words)).toBeVisible();
    const drawings = container.querySelectorAll("svg");
    expect(drawings.length).toBeGreaterThan(0);
    for (const drawing of drawings) expect(drawing).toHaveAttribute("aria-hidden", "true");
  });

  it("is where “What we check” leads, and the seven checks are not listed a second time", async () => {
    const Home = await home();
    const { container } = render(<Home />);
    expect(screen.getByRole("link", { name: "What we check" })).toHaveAttribute("href", "#features");
    expect(container.querySelectorAll("#features")).toHaveLength(1);
    expect(screen.getByRole("region", { name: NAME })).toHaveAttribute("id", "features");
    expect(screen.queryByRole("region", { name: "Seven checks. No hidden score." })).not.toBeInTheDocument();
  });

  it("puts the cursor in the hero's box", async () => {
    const Home = await home();
    render(<Home />);
    await userEvent.click(screen.getByRole("link", { name: "Check your project" }));
    expect(screen.getByRole("textbox", { name: "Type a project, builder or area" })).toHaveFocus();
  });
});
