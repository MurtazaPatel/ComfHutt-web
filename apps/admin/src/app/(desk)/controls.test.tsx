import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { said, type Control } from "@/lib/controls";
import ControlsPage from "./controls/page";

const me = vi.hoisted(() => ({ may: [] as string[] }));
vi.mock("@/components/Desk", () => ({ useMay: () => (p: string) => me.may.includes(p) }));
type Send = (...a: unknown[]) => Promise<unknown>;
const clerk = vi.hoisted(() => ({ wrap: (f: (...a: unknown[]) => Promise<unknown>) => f }));
vi.mock("@clerk/nextjs", () => ({ useReverification: (f: Send) => clerk.wrap(f) }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event("close")); };
});

const control = (over: Partial<Control>): Control => ({
  key: "chat.on", label: "Chat", help: "The chat.", kind: "switch", unit: null, min: null, max: null, wired: true, write: "controls.write",
  value: true, from: "staff", ignored: false, server_value: true, version: 3, changed_by: "a@comfhutt.com", changed_at: "2026-01-01T00:00:00Z", reason: "because", ...over,
});
const money = control({ key: "money.daily", label: "Daily AI money", kind: "number", unit: "USD", min: 1, max: 50, value: 5, write: "money.write" });
let controls: Control[], reply: { status: number; body: unknown };
const server = vi.fn(async (_url: string, init?: RequestInit) => init?.method === "POST"
  ? new Response(JSON.stringify(reply.body), { status: reply.status })
  : new Response(JSON.stringify({ up_to_date: true, read_at: null, controls })));
beforeEach(() => { me.may = ["controls.read", "controls.write"]; controls = [control({})]; reply = { status: 200, body: {} }; clerk.wrap = (f) => f; server.mockClear(); vi.stubGlobal("fetch", server); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const sent = () => server.mock.calls.filter(([, i]) => i?.method === "POST").map(([url, i]) => [url, JSON.parse(i!.body as string)]);
const click = async (name: string) => fireEvent.click(await screen.findByRole("button", { name }));
const why = (text: string) => fireEvent.change(screen.getByLabelText("Why"), { target: { value: text } });
const dialog = () => screen.getByRole("dialog");
const button = (name: string) => within(dialog()).getByRole("button", { name });

describe("said", () => {
  const usd = { kind: "number", unit: "USD" } as const, flag = { kind: "flag", unit: null } as const, notice = { kind: "notice", unit: null } as const;
  it("puts each kind in words", () => {
    expect([said({ kind: "switch", unit: null }, true), said({ kind: "switch", unit: null }, false)]).toEqual(["On", "Off"]);
    expect(said(usd, 5)).toBe("$5");
    expect(said({ kind: "number", unit: "places" }, 10)).toBe("10 places");
    expect(said({ kind: "number", unit: null }, 10)).toBe("10");
    expect(said({ kind: "number", unit: "answers" }, null)).toBe("No limit");
    expect(said({ kind: "number", unit: "answers" }, 0)).toBe("0 answers");
    expect(said(flag, { on: true, percent: 25 })).toBe("Shown to 25% of visitors");
    expect(said(flag, { on: true, percent: 0 })).toBe("Shown to nobody");
    expect(said(flag, { on: false, percent: 50 })).toBe("Shown to nobody");
    expect(said(notice, null)).toBe("Not shown");
    expect(said(notice, { en: "Hello", until: "2020-01-01T00:00:00Z" })).toMatch(/^Over since 1 Jan/);
    expect(said(notice, { en: "Hello", until: "2099-01-01T00:00:00Z" })).toMatch(/^Shown until 1 Jan.*: Hello$/);
  });
});

describe("the controls screen", () => {
  it("shows an admin the money, without a way to change it", async () => {
    controls = [control({}), money];
    render(<ControlsPage />);
    expect(await screen.findByText("$5")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Daily AI money/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Switch off: Chat" })).toBeInTheDocument();
  });
  it("switches off with value, version and a reason of 5 characters", async () => {
    render(<ControlsPage />);
    await click("Switch off: Chat");
    expect(button("Switch off")).toBeDisabled();
    why("abcd");
    expect(button("Switch off")).toBeDisabled();
    why("  abcd  ");
    expect(button("Switch off")).toBeDisabled();
    why("costs too much");
    fireEvent.click(button("Switch off"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(sent()).toEqual([["/api/controls/chat.on", { value: false, version: 3, reason: "costs too much" }]]);
  });
  it("sets a monthly number where there was none, and takes it back to none", async () => {
    const month = control({ key: "chat.high_per_month", label: "High answers a month", kind: "number", unit: "answers", min: 1, max: 1000, value: null, from: "server", server_value: null, version: 0 });
    controls = [month];
    render(<ControlsPage />);
    expect(await screen.findByText("No limit")).toBeInTheDocument();
    await click("Change: High answers a month");
    const field = screen.getByLabelText("Number, from 1 to 1000");
    expect(field).toHaveValue(null);
    why("as the founder chose");
    expect(button("Save")).toBeDisabled();
    fireEvent.change(field, { target: { value: "10" } });
    controls = [{ ...month, value: 10, from: "staff", version: 1 }];
    fireEvent.click(button("Save"));
    await click("Back to the server's value: High answers a month");
    expect(dialog()).toHaveTextContent("It becomes: No limit");
    expect(sent()).toEqual([["/api/controls/chat.high_per_month", { value: 10, version: 0, reason: "as the founder chose" }]]);
  });
  it("stays open with the server's sentence after a 409", async () => {
    reply = { status: 409, body: { error: { message: "Someone else changed it first." } } };
    render(<ControlsPage />);
    await click("Switch off: Chat");
    why("costs too much");
    fireEvent.click(button("Switch off"));
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent("Someone else changed it first.");
  });
  // Whether a window can really be used is shown in a browser: scripts/proof/identity.mjs. Here: what our window does.
  it("steps aside while the sign-in service asks, comes back after a cancel with the words kept, and is gone after the proof", async () => {
    let end = { yes: () => {}, no: () => {} };
    clerk.wrap = (f) => async (...a) => {
      const r = await f(...a);
      if (!(r as { clerk_error?: unknown }).clerk_error) return r;
      await new Promise<void>((yes, no) => { end = { yes, no: () => no(new Error("cancelled")) }; });
      return f(...a);
    };
    reply = { status: 403, body: { clerk_error: { type: "forbidden", reason: "reverification-error" } } };
    render(<ControlsPage />);
    await click("Switch off: Chat");
    why("costs too much");
    fireEvent.click(button("Switch off"));
    expect(button("Cancel")).toBeDisabled();
    expect(await screen.findByRole("status")).toHaveTextContent("Confirm that it is you");
    expect(screen.queryByRole("dialog")).toBeNull();
    end.no();
    expect(await within(await screen.findByRole("dialog")).findByRole("alert")).toHaveTextContent("You did not confirm that it is you, so nothing was changed.");
    expect(screen.getByLabelText("Why")).toHaveValue("costs too much");
    expect(sent()).toHaveLength(1);

    fireEvent.click(button("Switch off"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    reply = { status: 200, body: {} };
    end.yes();
    await waitFor(() => expect(sent()).toHaveLength(3));
    await waitFor(() => expect(screen.queryByLabelText("Why")).toBeNull());
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("undoes with one click, sending only the version", async () => {
    render(<ControlsPage />);
    await click("Undo the last change: Chat");
    await waitFor(() => expect(sent()).toEqual([["/api/controls/chat.on/undo", { version: 3 }]]));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("says when nothing obeys a control yet", async () => {
    controls = [control({ wired: false })];
    render(<ControlsPage />);
    expect(await screen.findByText(/nothing obeys it yet/)).toBeInTheDocument();
  });
  it.each(["0", "51", ""])("cannot send the number %j", async (value) => {
    me.may = ["money.write"]; controls = [money];
    render(<ControlsPage />);
    await click("Change: Daily AI money");
    why("a good reason");
    expect(button("Save")).toBeEnabled();
    fireEvent.change(screen.getByLabelText(/US dollars a day/), { target: { value } });
    expect(button("Save")).toBeDisabled();
    fireEvent.click(button("Save"));
    expect(sent()).toEqual([]);
  });
  it.each(["UTC", "America/Los_Angeles", "Asia/Kolkata", "Pacific/Auckland"])("sends the notice's time as Indian time when the computer is in %s", async (zone) => {
    vi.stubEnv("TZ", zone);
    controls = [control({ key: "site.notice", label: "Notice", kind: "notice", value: null })];
    render(<ControlsPage />);
    await click("Change: Notice");
    fireEvent.change(screen.getByLabelText(/^English/), { target: { value: "Closed tonight" } });
    fireEvent.change(screen.getByLabelText("Until (Indian time)"), { target: { value: "2026-12-31T18:00" } });
    why("new year");
    fireEvent.click(button("Save"));
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0][1].value.until).toBe("2026-12-31T12:30:00.000Z");
  });
  it("shows the text of a notice as text", async () => {
    controls = [control({ key: "site.notice", label: "Notice", kind: "notice", value: { en: "<b>bold</b> news", gu: "", tone: "info", until: "2099-01-01T00:00:00Z" } })];
    const { container } = render(<ControlsPage />);
    expect(await screen.findByText(/<b>bold<\/b> news/)).toBeInTheDocument();
    expect(container.querySelector("b")).toBeNull();
  });
});
