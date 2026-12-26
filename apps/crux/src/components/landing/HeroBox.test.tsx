import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InEnglish } from "@/components/ask/InEnglish";
import { createMockIndexRow } from "@/lib/fg1/factories";
import { getFg1DataProvider } from "@/lib/fg1/provider";
import type { PublicIndexRow } from "@/lib/fg1/types";
import HeroBox from "./HeroBox";

const { push, handOff } = vi.hoisted(() => ({ push: vi.fn(), handOff: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/ask/handoff", () => ({ handOff }));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
vi.mock("@/lib/fg1/provider", () => {
  const provider = { getIndex: vi.fn(), search: vi.fn() };
  return { getFg1DataProvider: () => provider };
});

const row = (id: string, n: string, a: string | null = "Ahmedabad City", m: PublicIndexRow["m"] = "lettered") => createMockIndexRow({ id, n, a, m, g: m === "lettered" ? "B" : null });
const ROWS = [row("3", "Gharana"), row("9", "Not Yet Heights", "Sanand", "not_graded"), row("1", "Paradise Exotica"), row("2", "The Grand Serenity")];
const provider = vi.mocked(getFg1DataProvider());
const answer = <T,>(data: T) => ({ data, source: "api" as const, offline: false });
const index = (rows: PublicIndexRow[]) => answer({ rows }) as Awaited<ReturnType<typeof provider.getIndex>>;

const line = () => screen.getByRole("button", { name: "Choose a project we have graded" });
const box = () => screen.getByRole("textbox", { name: "Type a project, builder or area" });
const list = () => screen.queryByRole("list", { name: "Projects we have graded" });
const names = () => within(list()!).getAllByRole("button");

/** jsdom matches no media query. This one is a computer with a mouse. */
function withMouse() {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("pointer: fine"), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}
async function show(rows: PublicIndexRow[] = ROWS) {
  provider.getIndex.mockResolvedValue(index(rows));
  provider.search.mockResolvedValue(answer([]));
  render(<section><InEnglish><HeroBox /></InEnglish><a href="/after">After</a></section>);
  await act(async () => {});
  return userEvent.setup();
}

describe("the list that comes out of the hero's box", () => {
  beforeEach(() => { push.mockClear(); handOff.mockClear(); });
  afterEach(() => vi.unstubAllGlobals());

  it("has every project with a letter, in the index's order, and no grade or shared area", async () => {
    const user = await show();
    expect(list()).toBeNull();
    expect(line()).toHaveAttribute("aria-expanded", "false");
    await user.click(line());
    expect(names().map((name) => name.textContent)).toEqual(["Gharana", "Paradise Exotica", "The Grand Serenity"]);
    expect(line()).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(line().getAttribute("aria-controls")!)).toContainElement(list());
    expect(screen.getByRole("status")).toHaveTextContent("3 graded projects.");
  });

  it("says the area only when the listed projects are in different ones, and tells apart two of one name", async () => {
    const user = await show([row("1", "Gharana"), row("2", "Gharana", "Sanand"), row("3", "Celestial Living", null)]);
    await user.click(line());
    expect(names().map((name) => name.textContent)).toEqual(["GharanaAhmedabad City, Record 1", "GharanaSanand, Record 2", "Celestial Living"]);
  });

  it("opens the project that was tapped in the chat", async () => {
    const user = await show();
    await user.click(line());
    await user.click(screen.getByRole("button", { name: "Paradise Exotica" }));
    expect(handOff).toHaveBeenCalledWith(expect.objectContaining({ row: ROWS[2] }));
    expect(push).toHaveBeenCalledOnce();
  });

  it("goes through the names with the arrow keys, and Escape gives focus back to the line", async () => {
    const user = await show();
    line().focus();
    await user.keyboard("{Enter}");
    expect(names()[0]).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(names()[2]).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(list()).toBeNull();
    expect(line()).toHaveFocus();
  });

  it("opens from the empty box with a mouse, stays closed after Escape, and closes on Tab and on a press outside", async () => {
    withMouse();
    const user = await show();
    await user.click(box());
    expect(list()).toBeVisible();
    await user.keyboard("{ArrowDown}");
    expect(names()[0]).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(list()).toBeNull();
    expect(box()).toHaveFocus();

    await user.click(box());
    expect(list()).toBeVisible();
    await user.tab();
    expect(names()[0]).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "After" })).toHaveFocus();
    expect(list()).toBeNull();

    await user.click(box());
    await user.click(document.body);
    expect(list()).toBeNull();
  });

  it("does not open on a touch in the box, where the keyboard comes up", async () => {
    const user = await show();
    await user.click(box());
    expect(box()).toHaveFocus();
    expect(list()).toBeNull();
  });

  it("puts what the search finds in the same place, without an empty moment between", async () => {
    const user = await show();
    let found!: (rows: PublicIndexRow[]) => void;
    provider.search.mockReturnValue(new Promise((resolve) => { found = (rows) => resolve(answer(rows)); }));
    await user.click(line());
    await user.type(box(), "gh");
    const panel = document.getElementById("hero-projects");
    expect(list()).toBeVisible();
    await act(async () => found([ROWS[0]]));
    expect(list()).toBeNull();
    expect(document.getElementById("hero-projects")).toBe(panel);
    expect(screen.getByRole("list", { name: "Matching projects" })).toBeVisible();
    await user.clear(box());
    expect(list()).toBeVisible();
  });

  it("holds the place while the list is slow, and keeps a working box when it does not come", async () => {
    let fail!: () => void;
    provider.getIndex.mockReturnValue(new Promise((_, reject) => { fail = () => reject(new Error("down")); }));
    provider.search.mockResolvedValue(answer([]));
    render(<section><InEnglish><HeroBox /></InEnglish></section>);
    const user = userEvent.setup();
    await user.click(line());
    expect(screen.getByText("Getting the list")).toBeVisible();
    await act(async () => fail());
    expect(screen.getByText("Type the name of any Ahmedabad project to begin.")).toBeVisible();
    expect(document.getElementById("hero-projects")).toBeNull();
    expect(box()).toHaveFocus();
    await user.type(box(), "Is Gharana late?{Enter}");
    await waitFor(() => expect(handOff).toHaveBeenCalledWith(expect.objectContaining({ text: "Is Gharana late?" })));
  });
});
