import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";

vi.mock("@clerk/nextjs", () => ({ useAuth: () => ({ isSignedIn: false }) }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

const payload = createMockGradePayload();
const props = { params: Promise.resolve({ id: payload.project.project_id }) };

describe("the chat switch", () => {
  beforeEach(() => {
    vi.resetModules();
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
});
