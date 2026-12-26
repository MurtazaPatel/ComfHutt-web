import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { currentPass, keepAllowance, keepMonth, keepPass, reloadAllowance } from "@/lib/ask/allowance";
import { effortChoice } from "@/lib/ask/effort";
import { readUsage, usage } from "@/lib/ask/usage";
import { en } from "@/lib/ask/words/en";
import { gu } from "@/lib/ask/words/gu";
import { live } from "@/lib/live/live";
import { EffortMenu, HighGone, useEffort } from "./EffortMenu";
import { PlotMap } from "./PlotMap";
import { OpenUsage } from "./UsageLink";
import { UsageView } from "./UsageView";
import { viewFromPath } from "./views";
import { WorkingLine } from "./WorkingLine";

const DAY = "2126-12-26T18:30:00.000Z", MONTH = "2126-12-31T18:30:00.000Z";
const today = (left: number, per_day = 10) => ({ left, per_day, uses: { instant: 1, medium: 1, high: 2 }, resets_at: DAY });
const high = (left: number | null, per_month = 10, sign_in = false) => ({ left, per_month, resets_at: MONTH, sign_in });
let said: object | null, asked: { url: string; init: RequestInit }[];
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  said = { today: today(5), high: high(4) }; asked = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    if (!url.endsWith("/ask/usage")) return new Response("", { status: 503 });
    asked.push({ url, init });
    return said ? new Response(JSON.stringify(said)) : new Response("", { status: 503 });
  }));
  localStorage.clear(); sessionStorage.clear(); reloadAllowance(); usage.forget(); live.forget(); effortChoice.set("high");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });
const connect = async (token: string | null = null) => { let leave = () => {}; await act(async () => { leave = usage.connect(async () => token); await new Promise((r) => setTimeout(r, 0)); }); return leave; };
const page = (viewer: "in" | "out" = "out") => render(<UsageView viewer={viewer} signInHref="/signin" onSignIn={() => {}} />);
const drawn = (kind: string) => document.querySelectorAll(`[data-plot=${kind}]`).length;
const heading = (level: number) => screen.getAllByRole("heading", { level }).map((h) => h.textContent);

describe("Your questions", () => {
  it("has an address of its own, open to everybody", () => { expect(viewFromPath("/ask/usage")).toBe("usage"); });

  it("says each number with what it counts, out of how many, and when it returns", async () => {
    page(); await connect();
    expect(heading(1)).toEqual(["Your questions"]);
    expect(heading(2)).toEqual(["5 questions left todayOut of 10 a day. Free questions return at midnight, India time.", "4 High questions left this monthOut of 10 a month. They come back on 1 Jan 2127."]);
    expect(screen.getByText(/with High it counts as 2\. Answers straight from the records are always free/)).toBeInTheDocument();
    expect([drawn("open"), drawn("used")]).toEqual([9, 11]);
    expect(document.body.textContent).not.toMatch(/₹|buy|upgrade/i);
  });

  it("is right at full, at the last one and at zero", async () => {
    page(); await connect();
    for (const [left, words, open] of [[10, /^10 questions/, 20], [1, /^1 question left/, 2], [0, /^0 questions/, 0]] as const) {
      said = { today: today(left), high: high(left) }; await act(() => usage.refresh(0));
      expect(heading(2)[0]).toMatch(words); expect(drawn("open")).toBe(open); expect(drawn("used")).toBe(20 - open);
    }
  });

  it("says plainly that the count could not be read, and reads it again on a tap", async () => {
    said = null; page(); await connect();
    expect(screen.getByText(en.usage.away)).toBeInTheDocument(); expect(drawn("open") + drawn("used")).toBe(0);
    expect(document.body.textContent).not.toMatch(/\d/);
    said = { today: today(7), high: null };
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Try again" })); await new Promise((r) => setTimeout(r, 0)); });
    expect(heading(2)).toHaveLength(1); expect(heading(2)[0]).toMatch(/^7 questions/);
    expect(document.body.textContent, "no monthly number, no monthly part").not.toMatch(/month/);
  });

  it("keeps today's number when only the month is unknown", async () => {
    said = { today: today(7), high: high(null) }; page(); await connect();
    expect(heading(2)).toHaveLength(1); expect(screen.getByText(en.usage.monthAway)).toBeInTheDocument();
  });
  it("asks again by itself while the month is unknown, and not once it is known", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true }); said = { today: today(7), high: high(null) }; page(); await connect(); const before = asked.length;
    said = { today: today(7), high: high(6) }; await act(() => vi.advanceTimersByTimeAsync(8_100)); expect(asked).toHaveLength(before + 1); expect(heading(2)[1]).toMatch(/^6 High/);
    await act(() => vi.advanceTimersByTimeAsync(30_000)); expect(asked).toHaveLength(before + 1);
  });

  it("asks guests to sign in for High when they have none, and tells an account where it counts", async () => {
    said = { today: today(7), high: high(0, 0, true) }; page(); await connect();
    expect(screen.getByText(/High is for people who are signed in/)).toBeInTheDocument(); expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/signin");
    cleanup(); usage.forget(); said = { today: today(7), high: high(3) }; page("in"); await connect("key");
    expect(screen.getByText(/counted for your account, on every device/)).toBeInTheDocument();
    expect((asked.at(-1)!.init.headers as Record<string, string>).authorization).toBe("Bearer key");
  });

  it("draws one plot for each question, and cuts the land once when they are too many", () => {
    const { rerender } = render(<PlotMap today={{ total: 30, left: 12 }} month={null} />);
    expect([drawn("open"), drawn("used")]).toEqual([12, 18]);
    rerender(<PlotMap today={{ total: 50, left: 33 }} month={{ total: 1000, left: 1000 }} />);
    expect([drawn("open"), drawn("used")]).toEqual([2, 1]);
    rerender(<PlotMap today={{ total: 50, left: 0 }} month={null} />); expect([drawn("open"), drawn("used")]).toEqual([0, 1]);
    expect(document.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("reading what is left", () => {
  it("sends the pass in the body and never in the address", async () => {
    keepPass("m1.sealed", MONTH); await connect();
    expect(asked[0]!.url).not.toContain("m1.sealed"); expect(asked[0]!.init).toMatchObject({ method: "POST", credentials: "omit", body: JSON.stringify({ visitor: "m1.sealed" }) });
  });
  it("takes the whole of an answer or nothing", async () => {
    const read = (body: unknown) => readUsage(null, null, undefined, (async () => new Response(JSON.stringify(body))) as typeof fetch);
    expect(await read({ today: today(3), high: null })).toMatchObject({ today: { left: 3 }, high: null });
    for (const bad of [{}, { today: today(3) }, { today: today(-1), high: null }, { today: today(3), high: { left: 2 } }]) expect(await read(bad)).toBeUndefined();
  });
  it("asks at most once in ten seconds, and a late answer for somebody else is dropped", async () => {
    await connect(); await act(() => usage.refresh()); expect(asked).toHaveLength(1);
    let free = (_: string | null) => {}; const slow = new Promise<string | null>((r) => { free = r; });
    usage.connect(() => slow); said = { today: today(1), high: high(1) }; await connect(); said = { today: today(9), high: high(9) };
    await act(async () => { free("old"); await new Promise((r) => setTimeout(r, 0)); });
    expect((await import("@/lib/ask/allowance")).highMonth.get()?.left).toBe(1);
  });
  it("keeps a pass for the month when the service says so, and only then", () => {
    const allowance = { left: 1, perDay: 10, uses: { instant: 1, medium: 1, high: 2 }, resetsAt: "2026-12-26T18:30:00.000Z" }, tomorrow = Date.parse("2026-12-27T06:00:00Z");
    keepAllowance("v1.day", allowance); expect(currentPass(tomorrow)).toBeNull();
    keepAllowance("v1.day~m1.month", allowance, "2026-12-31T18:30:00.000Z"); expect(currentPass(tomorrow)).toBe("v1.day~m1.month"); expect(currentPass(Date.parse("2026-12-31T18:30:00Z"))).toBeNull();
  });
});

describe("the levels when no High question is left", () => {
  const Level = () => <output>{useEffort()}</output>;
  const chat = (open = vi.fn()) => { render(<OpenUsage value={open}><EffortMenu /><HighGone /><Level /></OpenUsage>); return open; };
  const month = (left: number, signIn = false) => act(() => keepMonth({ left, perMonth: signIn ? 0 : 10, resetsAt: MONTH, signIn }));
  it("moves to Medium with one line, cannot be chosen, and gives the choice back", async () => {
    const open = chat(); await month(2); expect(screen.getByRole("status")).toHaveTextContent("high");
    await month(0);
    expect(screen.getByText(/^No High questions left until 1 Jan 2127\. Medium is chosen\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Effort: Medium" }));
    const item = screen.getByRole("menuitemradio", { name: /^High/ });
    expect(item).toHaveTextContent("HighNone left this month. Back on 1 Jan 2127"); expect(item).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(item); expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("menu")).getByRole("menuitem", { name: "Your questions" })); expect(open).toHaveBeenCalledOnce();
    await month(10); await waitFor(() => expect(screen.getByRole("button", { name: "Effort: High" })).toBeInTheDocument());
  });
  it("says nothing under the box to somebody who chose another level", async () => {
    effortChoice.set("medium"); chat(); await month(0); expect(screen.queryByText(/No High questions left/)).toBeNull();
  });
  it("asks a guest to sign in when guests have none", async () => {
    chat(); await month(0, true); expect(screen.getByText(/^High is for people who are signed in\. Medium is chosen for now\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Effort: Medium" })); expect(screen.getByRole("menuitemradio", { name: /^High/ })).toHaveTextContent("Sign in to use it");
  });
});

describe("the wait for a High answer", () => {
  it("says early that High takes one to two minutes, and says so when it takes longer", () => {
    vi.useFakeTimers(); render(<WorkingLine step="Weighing the record" effort="high" />);
    const line = () => screen.getByTestId("working-line").textContent;
    expect(line()).toBe("Weighing the record");
    act(() => { vi.advanceTimersByTime(5_000); }); expect(line()).toBe("Weighing the record. High takes one to two minutes");
    act(() => { vi.advanceTimersByTime(114_000); }); expect(line()).toBe("Weighing the record. High takes one to two minutes");
    act(() => { vi.advanceTimersByTime(2_000); }); expect(line()).toBe("Weighing the record. This one needs a little longer than two minutes");
    expect(en.effort.high.about).toMatch(/one to two minutes$/); expect(gu.effort.high.about).toMatch(/એકથી બે મિનિટ/);
  });
});
