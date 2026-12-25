import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isPrivatePath } from "./routes";

const protect = vi.fn(async () => {});
type Run = (auth: { protect: typeof protect }, request: { nextUrl: { pathname: string }; url: string }) => Promise<unknown>;
vi.mock("@clerk/nextjs/server", () => ({
  clerkMiddleware: (handler: unknown) => handler,
  createRouteMatcher: (patterns: string[]) => {
    const rules = patterns.map((pattern) => new RegExp(`^${pattern}/?$`));
    return (request: { nextUrl: { pathname: string } }) => rules.some((rule) => rule.test(request.nextUrl.pathname));
  },
}));

const asks = async (pathname: string) => {
  protect.mockClear();
  const { default: proxy } = await import("@/proxy");
  await (proxy as unknown as Run)({ protect }, { nextUrl: { pathname }, url: `http://crux.test${pathname}` });
  return protect.mock.calls.length > 0;
};

/** Every page and route handler in the app folder, as an address someone could open. */
function appAddresses(): string[] {
  const root = join(process.cwd(), "src/app");
  return readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => /(?:^|[\\/])(?:page|route)\.tsx?$/.test(file))
    .map((file) => `/${relative(root, join(root, file)).split(sep).slice(0, -1).filter((part) => !/^\(.*\)$/.test(part)).map((part) => part.replace(/^\[.*\]$/, "1")).join("/")}`)
    .sort();
}

/** THE PRIVATE PAGES. A page added under these stays private; removing one from here needs a reason. */
const PRIVATE_PAGES = [
  "/ask/chats/1", "/ask/reports", "/ask/reports/1", "/ask/settings",
  "/dashboard", "/dashboard/properties", "/dashboard/properties/1",
  "/dashboard/reports", "/dashboard/reports/1", "/dashboard/settings", "/onboarding",
];
/** In neither list on purpose: it answers "not found" by itself unless this is the local preview. */
// The Gujarati pages are only ever shown at the address of their English twin, which is the one checked here.
const HIDES_ITSELF = ["/preview-map", "/gu/ask", "/gu/ask/1", "/gu/ask/chats/1", "/gu/ask/reports", "/gu/ask/reports/1", "/gu/ask/settings", "/gu/p/1"];

describe("which pages ask for sign-in", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("FG1_SITE_LIVE", "1");
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("protects exactly the private pages, and every page file is accounted for", async () => {
    const addresses = appAddresses();
    expect(addresses.length).toBeGreaterThan(20);
    const asking: string[] = [];
    for (const address of addresses) if (await asks(address)) asking.push(address);
    expect(asking).toEqual(PRIVATE_PAGES);
    const { isPublicRoute } = await import("@/proxy");
    const uncovered = addresses.filter((pathname) => !PRIVATE_PAGES.includes(pathname) && !isPublicRoute({ nextUrl: { pathname } } as never));
    expect(uncovered.filter((path) => !HIDES_ITSELF.includes(path))).toEqual([]);
  });

  it("closes Reports and Settings, and no other address of the chat", async () => {
    for (const path of ["/ask/reports", "/ask/reports/", "/ask/reports/00000000-0000-4000-8000-000000000001", "/ask/settings", "/ask/chats", "/ask/chats/00000000-0000-4000-8000-000000000001", "/ASK/Settings", "/ask/%73ettings", "//ask/reports"]) expect(await asks(path), path).toBe(true);
    for (const path of ["/ask", "/ask/", "/ask/saved", "/ask/compare", "/ask/checklist", "/ask/report", "/ask/nope", "/p/19180", "/", "/signin", "/signin/google", "/methodology"]) expect(await asks(path), path).toBe(false);
  });

  it("leaves the one address our backend calls open, and nothing beside it", async () => {
    expect(await asks("/api/purge")).toBe(false);
    for (const path of ["/api/purge/x", "/api/purges", "/api/x", "/API/purge"]) expect(await asks(path), path).toBe(true);
  });

  it("sends a mistyped address on to the not-found page", async () => {
    for (const path of ["/nope", "/aks", "/methodolgy", "/p", "/ગુજરાત", "/projects/1"]) expect(await asks(path), path).toBe(false);
  });

  it("keeps private pages private however the address is written", () => {
    for (const path of ["/dashboard/", "/dashboard/anything/new", "/dashboards", "/DASHBOARD", "//dashboard", "/./dashboard", "/x/../dashboard", "/%64ashboard", "/%2564ashboard", "/dashboard%2Fsettings", "/%zz", "/\\dashboard", "/onboarding/x", "/api/x", "/trpc/x"]) {
      expect(isPrivatePath(path), path).toBe(true);
    }
  });
});
