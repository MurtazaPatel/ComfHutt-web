import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CGM21_CHECKS } from "@/content/cgm21";
import { createMockPublicIndex } from "@/lib/fg1/factories";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

const FOUND = {
  Price: /fair range for projects nearby/,
  Construction: /74% by 30 September 2026/,
  Neighbourhood: /going by the map/,
  Paperwork: /last update came on time/,
  Land: /24 of the 64 flats must wait/,
  Builder: /no other project under this firm’s name/,
  Courts: /a court we have not searched/,
};

describe("the example on the home page", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(createMockPublicIndex()))));
    Element.prototype.scrollIntoView = vi.fn();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  const home = async () => (await import("@/app/page")).default;

  it("stands below the hero, before and after first and the report second, both marked as made up", async () => {
    const Home = await home();
    const { container } = render(<Home />);
    const pain = screen.getByRole("region", { name: "Find the problem before you pay." });
    const report = screen.getByRole("region", { name: "This is what you get from CRUX." });
    const sections = [...container.querySelectorAll("main > section")];
    expect(sections.slice(0, 4)).toEqual([container.querySelector("#hero"), pain, report, container.querySelector("#how-it-works")]);
    expect(pain).toHaveTextContent("made-up example");
    expect(report).toHaveTextContent("Namuna Heights, a made-up example");
    expect(report).toHaveTextContent("Some courts are not searched yet. This is not a valuation.");
  });

  it("is finished without scripts", async () => {
    const Home = await home();
    const html = renderToString(<Home />);
    expect(html).toContain('data-play="static"');
    expect(html).toContain("Not after you pay.");
  });

  it("gives every check its finding by keyboard, one at a time", async () => {
    const { default: ExampleReport } = await import("./ExampleReport");
    render(<ExampleReport />);
    const user = userEvent.setup();
    const names = Object.keys(FOUND) as (keyof typeof FOUND)[];
    expect(names).toHaveLength(CGM21_CHECKS.length);
    expect(screen.getByRole("button", { name: "Land" })).toHaveAttribute("aria-pressed", "true");
    for (const name of names) {
      await user.tab();
      const button = screen.getByRole("button", { name });
      expect(button).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(screen.getAllByRole("button", { pressed: true })).toEqual([button]);
      const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
      const shown = [...panel.children].filter((item) => !item.classList.contains("invisible"));
      expect(shown).toHaveLength(1);
      expect(within(shown[0] as HTMLElement).getByText(FOUND[name])).toBeInTheDocument();
    }
  });

  it("calls the seven checks by the same names further down the page", async () => {
    const Home = await home();
    render(<Home />);
    const list = screen.getByRole("region", { name: "Seven checks. No hidden score." });
    for (const name of Object.keys(FOUND)) expect(within(list).getByRole("heading", { name })).toBeInTheDocument();
  });

  it("puts the cursor in the hero's box", async () => {
    const Home = await home();
    render(<Home />);
    await userEvent.click(screen.getByRole("link", { name: "Check your project" }));
    expect(screen.getByRole("textbox", { name: "Type a project, builder or area" })).toHaveFocus();
  });
});
