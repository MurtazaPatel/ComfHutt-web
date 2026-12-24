import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The sign-in service is a large download. Public pages do without it, and the pages that use it bring it themselves.
 * Both are easy to break with one import, so the imports are followed from every page here.
 */
const SRC = resolve("src"), APP = join(SRC, "app");
const SERVICE = /^@clerk\/nextjs(?:\/legacy)?$/;
const LATE = join(SRC, "components/auth/AccountService.tsx");

function file(from: string, name: string): string | null {
  const base = name.startsWith("@/") ? join(SRC, name.slice(2)) : name.startsWith(".") ? resolve(dirname(from), name) : null;
  if (!base) return null;
  return [base, `${base}.tsx`, `${base}.ts`, join(base, "index.ts"), join(base, "index.tsx")].find((path) => existsSync(path) && statSync(path).isFile()) ?? null;
}
function imports(path: string, late: boolean): string[] {
  const source = readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const still = [...source.matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm)].map((match) => match[1]!);
  return late ? [...still, ...[...source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)].map((match) => match[1]!)] : still;
}
/** How a page reaches the service, or null. */
function reaches(start: string, late = false): string | null {
  const seen = new Set([start]), queue = [start];
  for (let path = queue.pop(); path; path = queue.pop()) {
    if (path === LATE && path !== start) continue;
    for (const name of imports(path, late)) {
      if (SERVICE.test(name)) return path.slice(SRC.length + 1);
      const next = file(path, name);
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return null;
}
const files = readdirSync(APP, { recursive: true, encoding: "utf8" }).filter((name) => /(?:^|\/)(?:page|layout|error|global-error|not-found|template|loading)\.tsx$/.test(name)).map((name) => join(APP, name));
const carries = (folder: string): boolean => folder !== APP && ((existsSync(join(folder, "layout.tsx")) && /<ClerkProvider>/.test(readFileSync(join(folder, "layout.tsx"), "utf8"))) || carries(dirname(folder)));
const name = (path: string) => path.slice(APP.length + 1);
const publicOnes = files.filter((path) => !carries(dirname(path)));
const found = (late: boolean) => publicOnes.flatMap((path) => { const by = reaches(path, late); return by ? [`${name(path)} through ${by}`] : []; });

describe("the sign-in service", () => {
  it("is on the sign-in pages, first questions, dashboard and old score pages only", () => {
    expect([...new Set(files.filter((path) => carries(dirname(path))).map((path) => name(path).split("/")[0]))].sort()).toEqual(["(auth)", "dashboard", "onboarding", "score"]);
  });

  it("is in no public page's first download", () => {
    expect(publicOnes.map(name)).toEqual(expect.arrayContaining(["layout.tsx", "page.tsx", "ask/page.tsx", "p/[id]/page.tsx", "not-found.tsx"]));
    expect(found(false)).toEqual([]);
  });

  it("is never missing where it is used, late parts included", () => {
    expect(found(true)).toEqual([]);
  });

  it("is found by this test where it is used", () => {
    expect(reaches(join(APP, "(auth)/signin/page.tsx"))).not.toBeNull();
    expect(reaches(LATE)).not.toBeNull();
  });
});
