import { render, screen, within, fireEvent } from "@testing-library/react";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Desk, { SCREENS } from "./Desk";

const nav = vi.hoisted(() => ({ path: "/", signOut: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@clerk/nextjs", () => ({ useClerk: () => ({ signOut: nav.signOut }), useReverification: (f: unknown) => f }));
afterEach(() => { vi.unstubAllGlobals(); nav.path = "/"; });

const ALL = ["overview.read", "money.read", "behaviour.read", "chat.read", "projects.read", "projects.write", "controls.read", "controls.write", "money.write", "staff.manage", "history.read", "health.read", "numbers.export", "person.read", "feedback.read", "notes.use"];
const ROLES: Record<string, { may: string[]; screens: string[] }> = {
  owner: { may: ALL, screens: ["Overview", "Brief", "Investor summary", "Behaviour", "Visits", "Chat", "Projects", "Controls", "Health", "Support", "Notes", "People", "History"] },
  admin: { may: ALL.filter((p) => !["money.write", "staff.manage", "person.read"].includes(p)), screens: ["Overview", "Brief", "Investor summary", "Behaviour", "Visits", "Chat", "Projects", "Controls", "Health", "Support", "Notes", "History"] },
  analyst: { may: ["overview.read", "money.read", "behaviour.read", "chat.read", "projects.read", "health.read", "numbers.export", "notes.use"], screens: ["Overview", "Brief", "Investor summary", "Behaviour", "Visits", "Chat", "Projects", "Health", "Notes"] },
  support: { may: ["person.read", "feedback.read", "notes.use"], screens: ["Support", "Notes"] },
  intern: { may: ["overview.read", "behaviour.read", "chat.read", "notes.use"], screens: ["Overview", "Investor summary", "Behaviour", "Visits", "Chat", "Notes"] },
};
const HREF: Record<string, string> = { "/": "Overview", "/summary": "Investor summary", "/behaviour": "Behaviour", "/brief": "Brief", "/visits": "Visits", "/chat": "Chat", "/projects": "Projects", "/controls": "Controls", "/people": "People", "/history": "History", "/health": "Health", "/support": "Support", "/notes": "Notes" };

const serve = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
const open = () => render(<Desk><p>the screen itself</p></Desk>);

describe.each(Object.entries(ROLES))("the desk for %s", (role, { may, screens }) => {
  it("shows exactly their screens in the menu", async () => {
    serve({ email: "a@comfhutt.com", role, may });
    open();
    const menu = await screen.findByRole("navigation", { name: "Screens" });
    expect(within(menu).getAllByRole("link").map((a) => a.textContent)).toEqual(screens);
  });
  it.each(Object.entries(HREF))("on %s shows the screen only if it is theirs", async (href, name) => {
    nav.path = href;
    serve({ email: "a@comfhutt.com", role, may });
    open();
    await screen.findByRole("navigation", { name: "Screens" });
    const theirs = screens.includes(name);
    expect(screen.queryByText("the screen itself") !== null).toBe(theirs);
    expect(screen.queryByText(/not open to your role/) !== null).toBe(!theirs);
  });
});

it("tells an account that does not belong nothing about the site, and lets it sign out", async () => {
  serve({ error: "Not found" }, 404);
  const { container } = open();
  await screen.findByText("There is nothing here for this account");
  expect(container.textContent).not.toMatch(/crux|staff|admin/i);
  expect(screen.queryByText("the screen itself")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(nav.signOut).toHaveBeenCalledWith({ redirectUrl: "/signin" });
});

it("has a line in SCREENS for every page, and a page for every line", () => {
  const root = join(process.cwd(), "src/app/(desk)");
  const pages = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith("page.tsx"))
    .map((f) => "/" + relative(".", f).split(sep).slice(0, -1).join("/"));
  expect(pages.sort()).toEqual(SCREENS.map(([href]) => href as string).sort());
});
