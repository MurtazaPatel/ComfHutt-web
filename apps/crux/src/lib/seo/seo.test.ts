import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LAUNCH_PROJECTS } from "@/config/launch-projects";
import { createMockGradePayload } from "@/lib/fg1/factories";
import type { GradePayload } from "@/lib/fg1/types";

const base = createMockGradePayload();
const record = (id: string, change: Partial<GradePayload> = {}): GradePayload =>
  ({ ...base, ...change, project: { ...base.project, project_id: id, name: `Project <${id}>`, district: "Ahmedabad" } });

/** Answers for each project by its number: a record, or a status without one. */
function serve(answer: (id: string) => GradePayload | number) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const given = answer(String(url).split("/").pop()!);
    return typeof given === "number" ? new Response("{}", { status: given }) : new Response(JSON.stringify({ status: "graded", display_mode: given.display_mode, payload: given }));
  }));
}
const [first, second, ...rest] = LAUNCH_PROJECTS.map(({ id }) => id);

describe("what search engines and AI tools are told", () => {
  beforeEach(() => { vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1"); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("says homes when the price leaves the shops out, and units otherwise", async () => {
    const { projectDescription } = await import("./projects");
    const price = { per_sqft: 5785, as_of: "2026-10-07", basis: "unbooked" as const };
    const told = (covers?: "homes" | "commercial") => projectDescription(record(first, { facts: { ...base.facts!, price: covers ? { ...price, covers } : price } }));
    expect(told("homes")).toContain("₹5,785/sq ft carpet, unsold homes.");
    expect(told()).toContain("₹5,785/sq ft carpet, unsold units.");
    expect(told("commercial")).toContain("₹5,785/sq ft carpet, unsold shops and offices.");
  });

  it("lists every graded project, drops one with no public grade, and keeps one a build could not read", async () => {
    serve((id) => (id === first ? 404 : id === second ? 500 : record(id)));
    const { default: sitemap } = await import("@/app/sitemap");
    await expect(sitemap()).rejects.toThrow("could not be read");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    const entries = (await sitemap()).filter(({ url }) => url.includes("/p/"));
    expect(entries.map(({ url }) => url.split("/p/")[1])).toEqual([second, ...rest]);
    expect(entries[0].lastModified).toBeUndefined();
    expect(entries[1].lastModified).toEqual(new Date(base.graded_at));
  });

  it("never names a provisional letter without saying so", async () => {
    const provisional = record(first, { overall: { ...base.overall, output_level: "provisional" } });
    serve((id) => (id === first ? provisional : record(id)));
    const { GET } = await import("@/app/llms.txt/route");
    const line = (await (await GET()).text()).split("\n").find((text) => text.includes(`/p/${first})`));
    expect(line).toContain("(provisional)");
    const { projectJsonLd } = await import("./structured-data");
    expect(JSON.stringify(projectJsonLd(provisional))).toContain("(provisional)");
    const { namedLetter, projectTitle } = await import("./projects");
    expect(projectTitle(provisional, namedLetter(provisional))).toContain("(provisional)");
    const { generateMetadata } = await import("@/app/p/[id]/page");
    expect((await generateMetadata({ params: Promise.resolve({ id: first }) })).openGraph?.title).toContain("(provisional)");
  });

  it("gives a grade as an opinion, never as a rating or review, and cannot be broken by a name", async () => {
    const { jsonLdText, projectJsonLd } = await import("./structured-data");
    const text = jsonLdText(projectJsonLd(record(first)));
    expect(text).not.toMatch(/rating|review/i);
    expect(text).toContain("Not a valuation");
    expect(text).not.toContain("<");
    expect(JSON.parse(text)[0].about.name).toBe(`Project <${first}>`);
  });

  it("closes the same addresses to a named AI crawler as to everyone", async () => {
    const { default: robots } = await import("@/app/robots");
    const rules = robots().rules as { userAgent: string | string[]; disallow: string[] }[];
    expect(rules[1].userAgent).toContain("OAI-SearchBot");
    expect(rules[1].disallow).toEqual(rules[0].disallow);
  });
});
