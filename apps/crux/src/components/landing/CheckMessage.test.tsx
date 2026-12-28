import { render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/ask/words/en";
import { createMockPublicIndex } from "@/lib/fg1/factories";
import CheckMessage from "./CheckMessage";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

const TITLE = "The broker sent a message. Check it.";

describe("the broker's message on the home page", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

  it("shows each claim of the message with its result, in the chat's own words, and says it is made up", () => {
    render(<CheckMessage />);
    const section = screen.getByRole("region", { name: TITLE });
    const { results, told } = en.claims;
    const rows = within(section).getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("p")!.textContent)).toEqual([results.differs, results.differs, results.matches, results.not_on_record]);
    for (const row of rows) expect(within(row).getByText(told)).toBeInTheDocument();
    const claims = [...section.querySelectorAll("mark")].map((mark) => mark.textContent!);
    rows.forEach((row, i) => expect(claims[i]).toContain(row.querySelector("dd")!.textContent));
    expect(section).toHaveTextContent("A made-up message about a made-up project.");
    expect(section).toHaveTextContent("For projects CRUX has graded.");
  });

  it("is complete without scripts", () => {
    const html = renderToStaticMarkup(<CheckMessage />);
    expect(html).toContain('data-play="static"');
    expect(html).toContain("26 of 64 units booked (41%)");
  });

  it("leads to the chat", () => {
    render(<CheckMessage />);
    expect(screen.getByRole("link", { name: "Check a message" })).toHaveAttribute("href", "/ask");
  });

  it.each([["1", true], ["0", false]])("is on the home page only while typed questions are on (%s)", async (typed, there) => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT_TYPED", typed);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(createMockPublicIndex()))));
    const { default: Home } = await import("@/app/page");
    render(<Home />);
    expect(screen.queryByRole("region", { name: TITLE }) !== null).toBe(there);
  });
});
