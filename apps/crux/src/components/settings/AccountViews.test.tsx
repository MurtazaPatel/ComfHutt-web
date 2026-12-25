import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChatEnglish from "@/components/ask/ChatEnglish";
import { forgetLanguage } from "@/lib/ask/language";
import { resetVisit } from "@/lib/ask/visit";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { service } from "@/test/clerk";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

interface Row { id: string; propertyId: string; addressRaw: string | null; cruxScore: number | null; scoreGrade: string; searchedAt: string }
const row = (id: string, name: string, more: Partial<Row> = {}): Row => ({ id: `s-${id}`, propertyId: `p-${id}`, addressRaw: `${name}, DEMO Area, Ahmedabad, Gujarat`, cruxScore: 74, scoreGrade: "B+", searchedAt: "2026-07-03T08:00:00Z", ...more });
/** The account service of the test: what each account has, and every address that was asked. */
let accounts: Record<string, { name: string | null; email: string; rows: Row[] }>;
let asked: { path: string; token: string }[];
let answer: (path: string, id: string) => Promise<Response> | Response | null;

/** The sign-in service as the page has it, where the account screens look for it. */
function pageSays(id: string | null) {
  (globalThis as { Clerk?: unknown }).Clerk = { loaded: true, session: id && { user: { id }, getToken: async () => `token-${id}` } };
}
const signIn = (id: string) => { service.signedIn(id); pageSays(id); };
const main = () => within(screen.getByRole("main"));
const open = (view: "reports" | "settings", report?: string) => {
  window.history.replaceState({}, "", `/ask/${view}${report ? `/${report}` : ""}`);
  return render(<ChatEnglish initialView={view} initialReport={report} typedQuestions />);
};
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 80)); });
const slow = { timeout: 5000 };

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  resetVisit();
  service.reset();
  forgetLanguage();
  document.cookie = "crux-lang=; Max-Age=0; Path=/";
  asked = [];
  answer = () => null;
  accounts = {
    user_a: { name: "DEMO Asha", email: "asha@example.com", rows: [row("1", "DEMO One"), row("2", "DEMO Two", { scoreGrade: "Good", searchedAt: "2026-08-04T08:00:00Z" }), row("3", "DEMO Three", { scoreGrade: "NR", cruxScore: null, searchedAt: "2026-06-01T08:00:00Z" })] },
    user_b: { name: null, email: "bina@example.com", rows: [] },
  };
  const base = createMockGradePayload();
  provider = createFg1DataProvider({ fixtureMode: false, api: {
    getIndex: async () => createMockPublicIndex([createMockIndexRow({ id: "1", n: "DEMO ONE", t: [] }), createMockIndexRow({ id: "2", n: "DEMO Two Heights", t: [] })]),
    getGrade: async () => createMockGradeResponse({ ...base, project: { ...base.project, project_id: "1", name: "DEMO ONE" } }),
    getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
  } });
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname } = new URL(String(url), "http://crux.test");
    // Saved projects, chats and the answers about the person are read by the chat around these screens, from their own addresses. They are not what is tested here.
    if (/\/crux\/(?:kept|chats|about-me)(?:\/|$)/.test(pathname)) return new Response("{}", { status: 503 });
    const token = new Headers(init?.headers).get("authorization")?.replace("Bearer token-", "") ?? "";
    asked.push({ path: pathname, token });
    expect(init?.cache).toBe("no-store");
    const own = accounts[token];
    if (!own) return new Response("{}", { status: 401 });
    return await answer(pathname, token) ?? Response.json({ data: pathname.endsWith("/auth/me") ? { userId: token, displayName: own.name, email: own.email, planTier: "pro" } : { searches: own.rows } });
  }));
});

describe("Reports", () => {
  it("lists what was kept, newest first, marked as the older method, and never says a band word", async () => {
    signIn("user_a");
    open("reports");
    const rows = await main().findAllByRole("button", { name: /older method/ }, slow);
    expect(rows.map((item) => item.textContent)).toEqual([
      "DEMO Two74 of 100older method4 Aug 2026", "DEMO OneGrade B+older method3 Jul 2026", "DEMO ThreeNo grade was givenolder method1 Jun 2026",
    ]);
    expect(main().queryByText(/Good/)).toBeNull();
  });

  it("offers Ask CRUX only for a project of the public list with exactly that name", async () => {
    signIn("user_a");
    open("reports");
    await userEvent.click(await main().findByRole("button", { name: "Ask CRUX about DEMO ONE" }, slow));
    expect(window.location.pathname).not.toContain("reports");
    window.history.replaceState({}, "", "/ask");
  });

  it("does not offer it for a name that is only similar", async () => {
    signIn("user_a");
    open("reports");
    await main().findByRole("button", { name: "Ask CRUX about DEMO ONE" }, slow);
    expect(main().getAllByRole("button", { name: /^Ask CRUX about/ })).toHaveLength(1);
  });

  it("opens one result with its own address and goes back, with the keyboard following and nothing read twice", async () => {
    signIn("user_a");
    open("reports");
    await userEvent.click(await main().findByRole("button", { name: /DEMO One.*older method/ }, slow));
    expect(window.location.pathname).toBe("/ask/reports/s-1");
    expect(main().getByRole("heading", { name: "DEMO One" })).toHaveFocus();
    expect(main().getByText("DEMO Area, Ahmedabad, Gujarat")).toBeInTheDocument();
    expect(main().getByText("Result from 3 Jul 2026")).toBeInTheDocument();
    expect(main().getByText(/made with an older method/)).toBeInTheDocument();
    await userEvent.click(main().getByRole("button", { name: "All reports" }));
    expect(main().getByRole("button", { name: /DEMO One.*older method/ })).toHaveFocus();
    expect(asked.map(({ path }) => path)).toEqual(["/api/crux/searches/recent"]);
  });

  it("finds a result by the number an old link used, and says so when it is not there", async () => {
    signIn("user_a");
    const { unmount } = open("reports", "p-1");
    expect(await main().findByRole("heading", { name: "DEMO One" }, slow)).toBeInTheDocument();
    unmount();
    open("reports", "p-of-someone-else");
    expect(await main().findByText(/not in your account/, {}, slow)).toBeInTheDocument();
  });

  it("invites someone without results to check a project", async () => {
    signIn("user_b");
    open("reports");
    await userEvent.click(await main().findByRole("button", { name: "Check a project" }, slow));
    expect(window.location.pathname).toBe("/ask");
  });

  it("says when the service is down, keeps to the two reading addresses, and tries again when asked", async () => {
    signIn("user_a");
    answer = () => new Response("{}", { status: 503 });
    open("reports");
    expect(await main().findByRole("alert", {}, slow)).toHaveTextContent("could not be loaded");
    answer = () => null;
    await userEvent.click(main().getByRole("button", { name: "Try again" }));
    expect(await main().findAllByRole("button", { name: /older method/ })).toHaveLength(3);
    expect(new Set(asked.map(({ path }) => path))).toEqual(new Set(["/api/crux/searches/recent"]));
  });
});

describe("Settings", () => {
  it("shows the name and email of the account, no plan and no price, and leads to the privacy policy", async () => {
    signIn("user_a");
    open("settings");
    expect(await main().findByText("DEMO Asha", {}, slow)).toBeInTheDocument();
    expect(main().getByText("asha@example.com")).toBeInTheDocument();
    expect(main().getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("main").textContent).not.toMatch(/₹|\bpro\b|plan|delete/i);
    expect(asked.map(({ path }) => path)).toEqual(["/api/crux/auth/me"]);
  });

  it("changes the language in place and remembers it", async () => {
    signIn("user_a");
    open("settings");
    await main().findByText("DEMO Asha", {}, slow);
    await userEvent.click(main().getByRole("button", { name: "ગુજરાતી" }));
    expect(await main().findByRole("heading", { name: "સેટિંગ્સ" })).toBeInTheDocument();
    expect(document.cookie).toContain("crux-lang=gu");
    expect(main().getByText("DEMO Asha")).toBeInTheDocument();
  });

  it("signs out", async () => {
    signIn("user_a");
    open("settings");
    await userEvent.click(await main().findByRole("button", { name: "Sign out" }, slow));
    await waitFor(() => expect(screen.queryByText("asha@example.com")).toBeNull());
  });

  it("offers the sign-in service's own page only when it has a safe one", async () => {
    signIn("user_a");
    Object.assign((globalThis as unknown as { Clerk: object }).Clerk, { buildUserProfileUrl: () => "https://accounts.example.com/user" });
    const { unmount } = open("settings");
    expect(await main().findByRole("link", { name: /Change password/ }, slow)).toHaveAttribute("href", "https://accounts.example.com/user");
    unmount();
    Object.assign((globalThis as unknown as { Clerk: object }).Clerk, { buildUserProfileUrl: () => "javascript:alert(1)" });
    open("settings");
    await main().findByText("DEMO Asha", {}, slow);
    expect(main().queryByRole("link", { name: /Change password/ })).toBeNull();
  });
});

describe("whose things these are", () => {
  it("are never in the page the server sends", () => {
    signIn("user_a");
    for (const view of ["reports", "settings"] as const) expect(renderToString(<ChatEnglish initialView={view} typedQuestions />)).not.toMatch(/DEMO|example\.com/);
  });

  it("asks for nothing when nobody is signed in", async () => {
    open("reports");
    await settle();
    expect(main().getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/signin?return_to=%2Fask%2Freports");
    expect(asked).toEqual([]);
  });

  it("go at once when another account signs in, which then sees only its own", async () => {
    signIn("user_a");
    open("settings");
    await main().findByText("asha@example.com", {}, slow);
    pageSays("user_b");
    act(() => service.elsewhere("user_b"));
    expect(screen.queryByText("asha@example.com")).toBeNull();
    expect(await main().findByText("bina@example.com", {}, slow)).toBeInTheDocument();
    expect(screen.queryByText(/Asha/)).toBeNull();
  });

  it("are thrown away when the account changed while they were on their way", async () => {
    signIn("user_a");
    let arrive = () => {};
    answer = (_, id) => (id === "user_a" ? new Promise((done) => { arrive = () => done(Response.json({ data: { searches: accounts.user_a!.rows } })); }) : null);
    open("reports");
    await waitFor(() => expect(asked).toHaveLength(1), slow);
    pageSays("user_b");
    await act(async () => { arrive(); });
    await settle();
    expect(screen.queryByText(/DEMO/)).toBeNull();
  });

  it("are never asked for with another account's key, nor shown when the answer names someone else", async () => {
    service.signedIn("user_a");
    pageSays("user_b");
    const { unmount } = open("settings");
    expect(await main().findByRole("alert", {}, slow)).toBeInTheDocument();
    expect(asked).toEqual([]);
    unmount();
    pageSays("user_a");
    answer = () => Response.json({ data: { userId: "user_b", displayName: "DEMO Bina", email: "bina@example.com" } });
    open("settings");
    expect(await main().findByRole("alert", {}, slow)).toBeInTheDocument();
    expect(screen.queryByText(/Bina/)).toBeNull();
  });
});
