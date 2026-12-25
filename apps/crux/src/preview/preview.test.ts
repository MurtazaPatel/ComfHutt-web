import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../../next.config";
import { previewEnabled } from "./enabled";
import { PREVIEW_AREAS } from "./pages";

const files = (folder: string): string[] => readdirSync(folder, { recursive: true, encoding: "utf8" }).map((name) => join(folder, name)).filter((name) => statSync(name).isFile());

describe("the local preview", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("needs the setting and a build that is not a production one", () => {
    expect(previewEnabled({ NODE_ENV: "development", CRUX_LOCAL_PREVIEW: "1" })).toBe(true);
    expect(previewEnabled({ NODE_ENV: "development" })).toBe(false);
    expect(previewEnabled({ NODE_ENV: "development", CRUX_LOCAL_PREVIEW: "true" })).toBe(false);
    expect(previewEnabled({ NODE_ENV: "production", CRUX_LOCAL_PREVIEW: "1" })).toBe(false);
  });

  it.each([["production", "1"], ["development", ""]])("has no page list when NODE_ENV is %s and the setting is '%s'", async (mode, setting) => {
    vi.stubEnv("NODE_ENV", mode);
    vi.stubEnv("CRUX_LOCAL_PREVIEW", setting);
    const { default: Page } = await import("@/app/preview-map/page");
    await expect(Page()).rejects.toThrow(/404|NOT_FOUND/);
  });

  it("never swaps the sign-in service in a built app, whatever is set", () => {
    vi.stubEnv("CRUX_LOCAL_PREVIEW", "1");
    for (const phase of [PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER]) {
      expect(config(phase).turbopack).toBeUndefined();
      expect(config(phase).distDir).toBeUndefined();
    }
    expect(Object.keys(config(PHASE_DEVELOPMENT_SERVER).turbopack?.resolveAlias ?? {})).toContain("@clerk/nextjs/server");
    vi.stubEnv("CRUX_LOCAL_PREVIEW", undefined);
    expect(config(PHASE_DEVELOPMENT_SERVER).turbopack).toBeUndefined();
  });

  it("is imported by nothing in the app but its own page", () => {
    const users = files("src").filter((name) => /\.tsx?$/.test(name) && !name.startsWith(join("src", "preview")) && !/\.test\./.test(name) && /["'](?:@\/|(?:\.\.?\/)+)preview\//.test(readFileSync(name, "utf8")));
    expect(users).toEqual([join("src", "app", "preview-map", "page.tsx")]);
  });

  it("lists every page of the site", () => {
    const listed = new Set(PREVIEW_AREAS.flatMap((area) => area.pages.map((page) => page.route)));
    const routes = files(join("src", "app")).filter((name) => name.endsWith(`${sep}page.tsx`)).map((name) => `/${name.split(sep).slice(2, -1).filter((part) => !part.startsWith("(")).join("/")}`);
    expect(routes.filter((route) => !listed.has(route)).sort()).toEqual(["/gu/ask", "/gu/ask/[view]", "/gu/ask/chats/[id]", "/gu/ask/reports", "/gu/ask/reports/[id]", "/gu/ask/settings", "/gu/p/[id]", "/preview-map"]);
  });
});
