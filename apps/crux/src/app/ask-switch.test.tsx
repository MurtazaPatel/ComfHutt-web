import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

const payload = createMockGradePayload();
const props = { params: Promise.resolve({ id: payload.project.project_id }) };

describe("the chat switch", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PHASE", "phase-production-build"); // One stored answer stands for every project here, so the list of projects cannot be read.
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ status: "graded", display_mode: "lettered", payload }))));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("is off by default, leaving both present pages in place", async () => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", undefined);
    const { default: Home } = await import("./page");
    const { unmount } = render(<Home />);
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Which property are you checking?" })).toBeNull();
    unmount();
    const { default: Page } = await import("./p/[id]/page");
    render(await Page(props));
    expect(screen.getByRole("link", { name: "New search" })).toBeInTheDocument();
  });

  it("puts the grade in the server HTML of a shared link when on", async () => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    const { default: Page } = await import("./p/[id]/page");
    const html = renderToString(await Page(props));
    expect(html).toContain('data-testid="grade-letter"');
    expect(html).toContain("Conversation");
  });

  const links = () => screen.getAllByRole("link").map((link) => link.getAttribute("href"));

  it("keeps every address as it was when off", async () => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", undefined);
    const { default: Ask } = await import("./ask/page");
    await expect(Ask()).rejects.toThrow(/404|NOT_FOUND/);
    const { generateStaticParams } = await import("./ask/[view]/page");
    expect(generateStaticParams()).toEqual([]);
    const { default: sitemap } = await import("./sitemap");
    expect((await sitemap()).some(({ url }) => url.endsWith("/ask"))).toBe(false);
    const { default: robots } = await import("./robots");
    expect(JSON.stringify(robots())).not.toContain("/ask");
    const { default: NotFound } = await import("./not-found");
    render(<NotFound />);
    expect(links()).toContain("/#search");
    expect(links()).not.toContain("/ask");
  });

  it("opens the chat at /ask and leads there from the landing page when on", async () => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    const { default: Home } = await import("./page");
    const { unmount } = render(<Home />);
    expect(screen.getAllByRole("link", { name: "Grade a project" })[0]).toHaveAttribute("href", "/ask");
    expect(screen.getByRole("textbox", { name: "Type a project, builder or area" })).toBeInTheDocument();
    expect(links()).not.toContain("/#search");
    expect(links()).not.toContain("/score");
    expect(screen.queryByText(/more cities every week|3 free/i)).toBeNull();
    unmount();
    const { default: Ask } = await import("./ask/page");
    render(await Ask());
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /pricing/i })).toBeNull();
    const { default: sitemap } = await import("./sitemap");
    expect((await sitemap()).some(({ url }) => url.endsWith("/ask"))).toBe(true);
    const { default: robots } = await import("./robots");
    expect(JSON.stringify(robots())).toContain('"/ask/"');
  });
});
