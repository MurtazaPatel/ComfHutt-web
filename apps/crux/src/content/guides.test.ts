import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createMockGradePayload } from "@/lib/fg1/factories";
import { GUIDES } from "./guides";

const base = createMockGradePayload();
const POINT = { id: "note:n1", check_id: "D", tone: "look_closer", strength: 3, saw: "DEMO finding", why: "DEMO why", ask_crux: "DEMO?", ask_builder: null, suits: [] };
const serve = (points: unknown[], status = 200) => vi.stubGlobal("fetch", vi.fn(async (url: string) => {
  const payload = { ...base, project: { ...base.project, project_id: String(url).split("/").pop() }, contracts_version: "2.1.7", starting_points: points };
  return new Response(JSON.stringify(status === 200 ? { status: "graded", display_mode: payload.display_mode, payload } : {}), { status });
}));

describe("buyer guides", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("each has its own address, title and description, short enough for a search result, with sources", () => {
    for (const key of ["slug", "question", "searchTitle", "description"] as const) expect(new Set(GUIDES.map((guide) => guide[key])).size).toBe(GUIDES.length);
    for (const { searchTitle, description, sources } of GUIDES) {
      expect(searchTitle.length).toBeLessThanOrEqual(65);
      expect(description.length).toBeLessThanOrEqual(170);
      expect(sources.length).toBeGreaterThan(0);
    }
  });

  it("shows the real project only while its record still has the point", async () => {
    const { default: RealExample } = await import("@/components/guides/RealExample");
    const example = { project: "19180", point: "note:n1", about: "demo" };
    serve([POINT]);
    render(await RealExample(example));
    expect(screen.getByText("DEMO finding")).toBeInTheDocument();
    expect(screen.getByText(/Not a valuation/)).toBeInTheDocument();
    expect(await RealExample({ ...example, about: "another subject" })).toBeNull();
    serve([]);
    expect(await RealExample(example)).toBeNull();
    serve([], 500);
    expect(await RealExample(example)).toBeNull();
  });

  it("are all in the sitemap, with the project list", async () => {
    serve([]);
    const { default: sitemap } = await import("@/app/sitemap");
    const paths = (await sitemap()).map(({ url }) => new URL(url).pathname);
    expect(paths).toEqual(expect.arrayContaining(["/projects", "/guides", ...GUIDES.map(({ slug }) => `/guides/${slug}`)]));
  });
});
