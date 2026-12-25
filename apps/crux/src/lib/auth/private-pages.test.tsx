import { renderToString } from "react-dom/server";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.fn(async (): Promise<{ userId: string | null }> => ({ userId: null }));
vi.mock("@clerk/nextjs/server", () => ({ auth: () => auth() }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));

const ID = "00000000-0000-4000-8000-000000000001";
type Page = { default: (props: { params: Promise<{ id: string }> }) => Promise<ReactElement>; dynamic: string };
const PAGES: [string, string, () => Promise<unknown>][] = [
  ["Reports", "/ask/reports", () => import("@/app/ask/reports/page")],
  ["one result", `/ask/reports/${ID}`, () => import("@/app/ask/reports/[id]/page")],
  ["one chat", `/ask/chats/${ID}`, () => import("@/app/ask/chats/[id]/page")],
  ["one chat in Gujarati", `/ask/chats/${ID}`, () => import("@/app/gu/ask/chats/[id]/page")],
  ["Settings", "/ask/settings", () => import("@/app/ask/settings/page")],
  ["Reports in Gujarati", "/ask/reports", () => import("@/app/gu/ask/reports/page")],
  ["one result in Gujarati", `/ask/reports/${ID}`, () => import("@/app/gu/ask/reports/[id]/page")],
  ["Settings in Gujarati", "/ask/settings", () => import("@/app/gu/ask/settings/page")],
];
const make = async (load: () => Promise<unknown>, id = ID) => (await load() as Page).default({ params: Promise.resolve({ id }) });

/** proxy.ts turns people away first. These pages do not rely on it. */
describe.each(PAGES)("%s", (_, path, load) => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    auth.mockReset().mockResolvedValue({ userId: null });
  });

  it("sends someone signed out to sign in and back, before any of it is made", async () => {
    await expect(make(load)).rejects.toMatchObject({ digest: expect.stringContaining(`/signin?return_to=${encodeURIComponent(path)}`) });
  });

  it("is made fresh for each visit and holds nothing about the account", async () => {
    auth.mockResolvedValue({ userId: "user_demo" });
    expect((await load() as Page).dynamic).toBe("force-dynamic");
    expect(renderToString(await make(load))).not.toContain("user_demo");
  });

  it("does not exist while the chat is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "");
    vi.resetModules();
    await expect(make(load)).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  });
});

it("has no page for an address that cannot be a result", async () => {
  vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
  vi.resetModules();
  await expect(make(() => import("@/app/ask/reports/[id]/page"), "a b/../c")).rejects.toMatchObject({ digest: expect.stringContaining("404") });
});
