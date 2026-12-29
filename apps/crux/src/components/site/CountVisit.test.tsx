import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GUIDES } from "@/content/guides";
import { trackPageView } from "@/lib/fg1/analytics";
import { publicPage } from "@/lib/fg1/public-pages";
import { sanitizePublicEvent } from "@/lib/fg1/validation";
import CountVisit from "./CountVisit";

const at = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => at.path }));
vi.mock("@/lib/fg1/analytics", () => ({ trackPageView: vi.fn() }));
const track = vi.mocked(trackPageView);

describe("CountVisit", () => {
  beforeEach(() => track.mockReset());

  it("counts each page once, and the next page when the visitor moves on", () => {
    at.path = "/guides";
    const page = render(<CountVisit />);
    page.rerender(<CountVisit />);
    expect(track.mock.calls).toEqual([[{ tag: "guides" }]]);
    at.path = "/projects/20102/facts";
    page.rerender(<CountVisit />);
    expect(track.mock.calls[1]).toEqual([{ tag: "facts", project_id: "20102" }]);
    expect(track).toHaveBeenCalledTimes(2);
    expect(page.container).toBeEmptyDOMElement();
  });

  it.each(["/", "/ask", "/ask/saved", "/ask/chats/abc", "/ask/settings", "/p/20102", "/gu/ask", "/signin", "/signup", "/dashboard", "/onboarding", "/dispute", "/card/secret-token", "/projects/x/facts", "/guides/a/b", "/constructor"])(
    "leaves %s alone: it counts itself, or is private", (path) => { at.path = path; render(<CountVisit />); expect(track).not.toHaveBeenCalled(); });

  it("gives every guide its own tag, and the tag survives the check before sending", () => {
    const tags = GUIDES.map(({ slug }) => publicPage(`/guides/${slug}`)!.tag);
    expect(new Set(tags).size).toBe(GUIDES.length);
    for (const tag of [...tags, "facts", "projects"]) expect(sanitizePublicEvent({ ts: new Date().toISOString(), name: "page_view", session_rand: "tab_test_12345", tag })?.tag).toBe(tag);
  });
});
