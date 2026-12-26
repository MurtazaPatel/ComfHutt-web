import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetLanguage } from "@/lib/ask/language";
import { gu } from "@/lib/ask/words/gu";
import { live, type SiteNotice } from "@/lib/live/live";
import NoticeBar from "./NoticeBar";

/** What the server says of the notice. Undefined: it does not answer. */
const read = vi.fn<() => Promise<SiteNotice | null | undefined>>();
const server = async () => { const said = await read(); return said === undefined ? new Response("", { status: 503 }) : new Response(JSON.stringify({ chat: true, notice: said })); };
const notice = (over: Partial<SiteNotice> = {}): SiteNotice => ({ en: "Down at 11", gu: "૧૧ વાગ્યે બંધ", tone: "info", until: "2999-01-01", ...over });
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const show = async () => { const page = render(<NoticeBar />); await wait(); return page; };
const hide = (hidden: boolean) => Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
const root = document.documentElement;

describe("NoticeBar", () => {
  beforeEach(() => { vi.useFakeTimers(); live.forget(); vi.stubGlobal("fetch", server); vi.stubEnv("NEXT_PUBLIC_API_URL", "/api"); read.mockReset().mockResolvedValue(notice()); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); live.forget(); hide(false); });

  it("shows the line and moves the page down", async () => {
    await show();
    expect(screen.getByRole("status")).toHaveTextContent("Down at 11");
    expect(root).toHaveAttribute("data-notice");
    expect(root.style.getPropertyValue("--site-notice")).toBe("0px");
  });

  it("is Gujarati when that language is active and the line exists, else English", async () => {
    forgetLanguage(gu);
    const page = await show();
    expect(screen.getByText("૧૧ વાગ્યે બંધ")).toHaveAttribute("lang", "gu");
    expect(screen.getByRole("button", { name: "બંધ કરો" })).toBeInTheDocument();
    page.unmount();
    live.forget();
    read.mockResolvedValue(notice({ gu: "" }));
    await show();
    expect(screen.getByText("Down at 11")).toHaveAttribute("lang", "en");
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("closes, keeps the same text closed and shows a new one", async () => {
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(root).not.toHaveAttribute("data-notice");
    await wait(60_000);
    expect(screen.queryByRole("status")).toBeNull();
    read.mockResolvedValue(notice({ en: "Back now" }));
    await wait(60_000);
    expect(screen.getByRole("status")).toHaveTextContent("Back now");
  });

  it("keeps what is shown after a failed read and removes it after a null one", async () => {
    await show();
    read.mockResolvedValue(undefined);
    await wait(60_000);
    expect(screen.getByRole("status")).toHaveTextContent("Down at 11");
    read.mockResolvedValue(null);
    await wait(60_000);
    expect(screen.queryByRole("status")).toBeNull();
    expect(root).not.toHaveAttribute("data-notice");
    expect(root.style.getPropertyValue("--site-notice")).toBe("");
  });

  it("has role alert for a problem and shows markup as text", async () => {
    read.mockResolvedValue(notice({ tone: "problem", en: "<b>Down</b>" }));
    const { container } = await show();
    expect(screen.getByRole("alert")).toHaveTextContent("<b>Down</b>");
    expect(container.querySelector("b")).toBeNull();
  });

  it("asks nothing while hidden, and asks on return", async () => {
    hide(true);
    await show();
    await wait(60_000);
    expect(read).not.toHaveBeenCalled();
    hide(false);
    fireEvent(document, new Event("visibilitychange"));
    await wait();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("has a change on screen within a minute", async () => {
    read.mockResolvedValue(null);
    await show();
    read.mockResolvedValue(notice());
    await wait(60_000);
    expect(screen.getByRole("status")).toHaveTextContent("Down at 11");
  });
});
