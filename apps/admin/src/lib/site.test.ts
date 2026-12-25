// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../../next.config";
import robots from "@/app/robots";

afterEach(() => vi.unstubAllEnvs());

describe.each(["", "1"])("next.config with ADMIN_PREVIEW=%j", (preview) => {
  it.each([PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER])("never lists or frames any path in %s", async (phase) => {
    vi.stubEnv("ADMIN_PREVIEW", preview);
    const rules = await config(phase).headers!();
    expect(rules.map((r) => r.source)).toEqual(["/:path*"]);
    const headers = Object.fromEntries(rules[0].headers.map((h) => [h.key, h.value]));
    expect(headers["X-Robots-Tag"]).toContain("noindex");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });
  it.each([PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER])("has the preview stand-in only where allowed (%s)", (phase) => {
    vi.stubEnv("ADMIN_PREVIEW", preview);
    const allowed = preview === "1" && phase === PHASE_DEVELOPMENT_SERVER;
    expect(JSON.stringify(config(phase).turbopack ?? {}).includes("preview")).toBe(allowed);
  });
});

it("tells every robot to stay out", () => {
  expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
});

const src = join(process.cwd(), "src");
const sources = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.[cm]?[jt]sx?$/.test(f) && !/\.test\./.test(f));
const read = (f: string) => readFileSync(join(src, f), "utf8");

it("never puts raw HTML on a page", () => {
  expect(sources.length).toBeGreaterThan(10);
  expect(sources.filter((f) => read(f).includes("dangerouslySetInnerHTML"))).toEqual([]);
});
it("never imports the preview stand-in into the app", () => {
  const importers = sources.filter((f) => !f.split(sep).includes("preview") && /(from|import\()\s*["'](@\/|(\.\.?\/)+)preview\b/.test(read(f)));
  expect(importers).toEqual([]);
});
