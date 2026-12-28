import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload } from "@/lib/fg1/factories";
import PublicGradePage, { generateMetadata } from "./page";

vi.mock("@/lib/fg1/analytics", () => ({
  trackEvent: vi.fn(),
  trackPageView: vi.fn(),
}));

describe("signed-out /p/:id route", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([false, true])("renders the exact accepted letter (legacy fields: %s)", async (legacy) => {
    const payload = createMockGradePayload({ contracts_version: legacy ? "2.1.3" : "2.1.4" });
    const stored = legacy ? { ...payload, display_mode: undefined, grade_letter: undefined } : payload;
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({
      status: "graded",
      display_mode: legacy ? undefined : "lettered",
      payload: stored,
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const props = { params: Promise.resolve({ id: payload.project.project_id }) };
    render(await PublicGradePage(props));

    expect(screen.getByRole("heading", { name: payload.project.name })).toBeVisible();
    expect(screen.getByTestId("grade-letter")).toHaveTextContent(/^B\+$/);
    const metadata = await generateMetadata(props);
    expect(metadata.title).toContain("RERA check, Grade B+");
    expect(metadata.openGraph?.title).toContain(" · Grade B+");
    for (const [url, init] of fetchMock.mock.calls) {
      expect(url).toMatch(new RegExp(`/cgm21/public/grade/${payload.project.project_id}$`));
      expect(init?.headers).toEqual({ Accept: "application/json" });
    }
  });
});
