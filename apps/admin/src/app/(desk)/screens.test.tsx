import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Overview from "./page";
import Behaviour from "./behaviour/page";
import Chat from "./chat/page";
import Controls from "./controls/page";
import Health from "./health/page";
import History from "./history/page";
import Notes from "./notes/page";
import People from "./people/page";
import Projects from "./projects/page";
import Summary from "./summary/page";
import Support from "./support/page";

const me = vi.hoisted(() => ({ may: [] as string[] }));
vi.mock("@/components/Desk", () => ({ useMay: () => (p: string) => me.may.includes(p), useMe: () => ({ email: "a@comfhutt.com", role: "owner", may: me.may }) }));
vi.mock("@clerk/nextjs", () => ({ useReverification: (f: unknown) => f }));

const ALL = ["projects.write", "controls.write", "money.write", "numbers.export", "person.read", "feedback.read"];
let answers: Record<string, unknown>;
const server = vi.fn(async (url: string) => {
  const path = url.replace(/^\/api/, "").split("?")[0];
  return path in answers ? new Response(JSON.stringify(answers[path])) : new Response('{"error":"Not found"}', { status: 404 });
});
beforeEach(() => { me.may = ALL; server.mockClear(); vi.stubGlobal("fetch", server); });
afterEach(() => vi.unstubAllGlobals());

const T = "2026-12-20T10:00:00Z";
const day = (n: number, usd?: number) => ({ day: "2026-12-20", visitors: n, grade_viewers: n, questions: n, failed: 0, sign_ups: n, saves: n, ...(usd !== undefined && { usd }) });
const part = (kind: string, name: string, v: number | null) => ({ kind, name, questions: v ?? 0, usd: v ?? 0, first_p50: v, first_p95: v, total_p50: v, total_p95: v });
const project = (full: boolean) => ({ project_id: "123", name: "Green Homes", builder: full ? "Shah" : null, area: full ? "Bopal" : null, band: full ? "B" : null, display_mode: full ? "graded" : "not_graded", graded_at: full ? T : null, records_at: full ? T : null, why_not: null, hidden_reason: null, hidden_at: full ? null : T, missing: full ? ["P"] : [] });
const chat = (n: number) => ({ questions: n, answered: n, declined: n, failed: n, left: n, rested: n, claim_checks: n, from_store: n, usd: n, lines_shown: n, lines_refused: n });
const health = (full: boolean) => ({
  server: { build: full ? "abc" : null, started_at: T, ai: { ready: full, provider: full ? "azure" : "", answering: 0, waiting: 0, places: full ? 4 : 0 }, copies: null },
  database: { answers: full, ms: 0, bytes: full ? 5 * 1024 ** 3 : null }, settings_read_at: full ? T : null,
  last_run: full ? { status: "running", started_at: T, finished_at: null, failed: null } : null, alerts: full ? [{ id: "a", level: "act", text: "Look." }] : [],
});
const outside = { connected: true, devices: [{ name: "Phone", people: 3 }], languages: [{ name: "gu", people: 1 }], sources: [], pages: [], returned: [{ after: 1, share: 0.4 }, { after: 7, share: null }], links: { recordings: "https://x.test/r", heatmaps: "https://x.test/h", funnels: "https://x.test/f" } };
const steps = (n: number) => ({ visited: n, saw_grade: n, questions: n, sign_ups: n, saves: n });

const summary = (n: number) => ({ from: "2026-12-18", to: "2026-12-20", at: T, since: { visits: "2026-12-18", questions: "2026-12-19" }, totals: { visitors: n, grade_viewers: n, questions: n, sign_ups: n, saves: n }, projects_graded: n, answered: { of: n, n },
  days: ["2026-12-18", "2026-12-19", "2026-12-20"].map((d) => ({ day: d, visitors: n, questions: n })), languages: [], topics: [{ topic: "price", questions: n }] });

const PAGES: [string, ComponentType, Record<string, unknown>, Record<string, unknown>][] = [
  ["overview", Overview,
    { "/overview": { days: [day(3, 1), day(4, 2)], before: [day(2, 1)], now: { visitors_hour: 1, questions_hour: 2, failed_hour: 0, chat_on: true }, money: { today: 1, limit: 5 }, alerts: [{ id: "a", level: "watch", text: "Look." }] } },
    { "/overview": { days: [], before: [], now: { visitors_hour: 0, questions_hour: 0, failed_hour: 0, chat_on: false }, money: null, alerts: [] } }],
  ["investor summary", Summary, { "/summary": summary(3) }, { "/summary": { ...summary(0), since: { visits: null, questions: null }, projects_graded: null, days: [], topics: [] } }],
  ["behaviour", Behaviour,
    { "/behaviour": { own: { steps: steps(3), actions: [{ name: "search", n: 2, visitors: 1 }], sources: [{ source: "ad", visitors: 1 }], projects: [{ project_id: "1", name: null, visitors: 1 }] }, watched: outside } },
    { "/behaviour": { own: { steps: steps(0), actions: [], sources: [], projects: [] }, watched: { connected: false, why: "off" } } }],
  ["chat", Chat,
    { "/chat": { ...chat(2), parts: [part("effort", "high", 1200), part("lang", "gu", null)], topics: [{ topic: "price", questions: 2, unanswered: 0 }], failures: [{ failure: "time_out", n: 1 }], projects: [{ project_id: "1", name: null, questions: 1 }] } },
    { "/chat": { ...chat(0), parts: [], topics: [], failures: [], projects: [] } }],
  ["controls", Controls,
    { "/controls": { up_to_date: false, read_at: T, controls: [{ key: "flag.x", label: "New part", help: "h", kind: "flag", unit: null, min: null, max: null, wired: false, write: "controls.write", value: { on: true, percent: 5 }, from: "server", ignored: true, server_value: { on: false, percent: 0 }, version: 0, changed_by: null, changed_at: null, reason: null }] } },
    { "/controls": { up_to_date: true, read_at: null, controls: [] } }],
  ["health", Health, { "/health": health(true) }, { "/health": health(false) }],
  ["history", History,
    { "/history": { lines: [{ id: 2, at: T, who: "a@comfhutt.com", role: "owner", action: "setting.change", target: "chat.on", before: null, after: false, reason: "why" }, { id: 1, at: T, who: "a@comfhutt.com", role: "owner", action: "staff.add", target: null, before: null, after: { role: "intern", note: "", was: null }, reason: null }] } },
    { "/history": { lines: [] } }],
  ["notes", Notes,
    { "/notes": { notes: [{ id: 1, kind: "task", text: "Do it", author: "a", created_at: T, done_by: null, done_at: T }, { id: 2, kind: "note", text: "Seen", author: "a", created_at: T, done_by: null, done_at: null }] } },
    { "/notes": { notes: [] } }],
  ["people", People,
    { "/staff": { staff: [{ email: "a@comfhutt.com", role: "owner", active: true, added_by: "seed", created_at: T, last_seen_at: null }], roles: [{ role: "owner", may: ["notes.use"] }], permissions: ["notes.use"] } },
    { "/staff": { staff: [], roles: [], permissions: [] } }],
  ["projects", Projects,
    { "/projects": { page_size: 25, old_days: 30, counts: { all: 2, hidden: 1, not_graded: 1, old: 0 }, found: 2, projects: [project(true), { ...project(false), project_id: "124" }] },
      "/engine": { serving: "r1234567890", pinned: "r1234567890", runs: [{ run_id: "r1234567890", status: "complete", started_at: T, finished_at: null, projects_total: null, graded: null, not_graded: 0, failed: null, method: null, contracts_version: null }], wishes: [{ at: T, who: "a", project_id: "123", reason: null }], method: { version: "1", hash: "abcdef0123456789", order: ["L"], weights: { own_use: [1], rental: [1], growth: [1] } } } },
    { "/projects": { page_size: 25, old_days: 30, counts: { all: 0, hidden: 0, not_graded: 0, old: 0 }, found: 0, projects: [] },
      "/engine": { serving: null, pinned: null, runs: [], wishes: [], method: { version: "1", hash: "", order: [], weights: { own_use: [], rental: [], growth: [] } } } }],
  ["support", Support,
    { "/feedback": { feedback: [{ id: 1, page: "/p", project_id: null, reaction: "wrong_grade", text: null, has_email: false, created_at: T }] } },
    { "/feedback": { feedback: [] } }],
];

const settled = () => waitFor(() => { expect(server).toHaveBeenCalled(); expect(screen.queryByText("Loading")).toBeNull(); });
const clean = (container: HTMLElement) => {
  expect(screen.queryByRole("alert")?.textContent ?? "").not.toMatch(/not open|did not work/);
  expect(container.innerHTML).not.toMatch(/NaN|undefined|\bnull\b|Infinity/);
};

describe.each(PAGES)("%s", (_name, Screen, small, empty) => {
  it.each([["small", small], ["empty", empty]])("renders with %s answers", async (_kind, data) => {
    answers = data;
    const { container } = render(<Screen />);
    await settled();
    clean(container);
  });
});

it("shows an intern's overview without money", async () => {
  me.may = ["overview.read"];
  answers = { "/overview": { days: [day(3), day(4)], before: [], now: { visitors_hour: 1, questions_hour: 1, failed_hour: 0, chat_on: true }, money: null, alerts: [] } };
  const { container } = render(<Overview />);
  await settled();
  expect(container.textContent).not.toContain("AI money");
  clean(container);
});

it("sets whole days beside whole days, and claims no growth it cannot know", async () => {
  const at = (d: string, n: number) => ({ ...day(n), day: d });
  answers = { "/overview": { days: [at("2026-12-18", 0), at("2026-12-19", 9), at("2026-12-20", 1)], before: [], since: { visits: "2026-12-19", questions: null }, at: T,
    compare: { days: 7, visitors: { now: 40, before: null }, questions: { now: 30, before: 20 }, sign_ups: { now: 9, before: 10 }, saves: { now: 4, before: 0 } },
    now: { visitors_hour: 1, questions_hour: 1, failed_hour: 1, chat_on: true }, money: null, alerts: [] } };
  const { container } = render(<Overview />);
  await settled();
  for (const said of ["Last 7 full days: too new to compare.", "▲ 50% on the 7 days before", "▼ 10% on the 7 days before", "None in the 7 days before.", "Counted since 19 Dec."])
    expect(container.textContent).toContain(said);
  // The day before counting began is not drawn as a day with nobody.
  expect(screen.getByRole("table", { name: "Visits" }).querySelectorAll("tr")).toHaveLength(2);
  expect(screen.getByRole("table", { name: "Questions" }).querySelectorAll("tr")).toHaveLength(3);
  clean(container);
});

it("puts another number on the big chart, with its own whole days", async () => {
  answers = { "/overview": { days: ["2026-12-18", "2026-12-19", "2026-12-20"].map((d) => ({ ...day(5), day: d })), before: [], since: { visits: null, questions: null }, at: T,
    compare: { days: 7, visitors: { now: 40, before: 40 }, questions: { now: 30, before: 20 }, sign_ups: { now: 9, before: 10 }, saves: { now: 4, before: 0 } }, now: { visitors_hour: 1, questions_hour: 1, failed_hour: 1, chat_on: true }, money: null, alerts: [] } };
  render(<Overview />);
  await settled();
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Visits");
  fireEvent.click(screen.getByRole("button", { name: "Questions" }));
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Questions");
  expect(document.body.textContent).toContain("Last 7 full days: ▲ 50% on the 7 days before");
});

it("draws only full days and full weeks for investors", async () => {
  const { bars } = await import("@/lib/weeks");
  const days = (n: number) => Array.from({ length: n }, (_, i) => ({ day: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10), value: 1 }));
  expect(bars(days(10), "2026-10-10")).toMatchObject({ each: "day", rows: { length: 9 } });
  const long = bars(days(46), "2026-11-15");
  expect([long.each, long.rows.length, new Set(long.rows.map((r) => r.value)), long.rows.at(-1)?.day]).toEqual(["week", 6, new Set([7]), "2026-11-08"]);
  expect(bars([], "2026-10-10").rows).toEqual([]);
});

it("shows investors no money and no person, alone on the screen when asked, and comes back by Escape", async () => {
  answers = { "/summary": summary(3) };
  const { container } = render(<Summary />);
  await settled();
  expect(container.textContent).not.toMatch(/\$|@|AI money/);
  fireEvent.click(screen.getByRole("button", { name: "Full screen" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Home buyers ask");
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("never writes some as none", async () => {
  const { percent } = await import("@/lib/words");
  expect([percent(1, 1000), percent(999, 1000), percent(0, 10), percent(10, 10), percent(0, 0), percent(1, 4)]).toEqual(["Under 1%", "Over 99%", "0%", "100%", "Not known", "25%"]);
});

it("shows no look-up to somebody who may not look people up, and never asks", async () => {
  me.may = ["feedback.read"];
  answers = { "/feedback": { feedback: [] } };
  render(<Support />);
  await settled();
  expect(screen.queryByRole("button", { name: "Look up" })).toBeNull();
  expect(screen.queryByLabelText("Full email address")).toBeNull();
  expect(server.mock.calls.map(([url]) => url)).toEqual(["/api/feedback"]);
});

it.each([["an account", { account: "acc_1", since: T, plan: null, setup_done: null, saved_projects: 0, checklists: 0, saved_chats: 0, last_chat: null, saves_chats: false }, "acc_1"], ["no account", null, "No account with this address."]])(
  "forgets %s it found when the address changes", async (_what, person, shown) => {
    answers = { "/feedback": { feedback: [] }, "/person": { person } };
    const { container } = render(<Support />);
    const email = screen.getByLabelText("Full email address");
    fireEvent.change(email, { target: { value: "b@example.com" } });
    fireEvent.change(screen.getByLabelText("Why you look"), { target: { value: "they wrote to us" } });
    fireEvent.click(screen.getByRole("button", { name: "Look up" }));
    expect(await screen.findByText(shown)).toBeInTheDocument();
    clean(container);
    fireEvent.change(email, { target: { value: "c@example.com" } });
    expect(screen.queryByText(shown)).toBeNull();
  });
