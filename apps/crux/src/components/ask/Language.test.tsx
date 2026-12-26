import { asideUsage } from "@/lib/ask/usage-in-tests";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockGradePayload, createMockGradeResponse, createMockIndexRow, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { forgetLanguage } from "@/lib/ask/language";
import { leadAndRest } from "@/lib/ask/starts";
import { loadTexts, parseTexts, textsFor } from "@/lib/ask/texts";
import { resetVisit } from "@/lib/ask/visit";
import { gu } from "@/lib/ask/words/gu";
import { normalizeSearchText } from "@/lib/fg1/search";
import config from "../../../next.config";
import ChatEnglish from "./ChatEnglish";
import ChatGujarati from "./ChatGujarati";
import { HOME_LINES } from "./HomeLine";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

const base = createMockGradePayload();
const PAYLOAD = {
  ...base, project: { ...base.project, project_id: "1", name: "DEMO Heights" },
  starting_points: [{ id: "a", check_id: "D" as const, tone: "look_closer" as const, strength: 3 as const, saw: "DEMO pace is behind", why: "DEMO why", ask_crux: "DEMO question?", ask_builder: null, suits: [] }],
};
const TEXTS = { "DEMO pace is behind": "ડેમો કામ પાછળ છે", "DEMO why": "ડેમો કારણ", "DEMO question?": "ડેમો પ્રશ્ન?", "DEMO Heights": "ખોટું નામ" };
const initial = { projectId: "1", result: { kind: "graded" as const, payload: PAYLOAD } };
const records = [{ id: "1", gradedAt: PAYLOAD.graded_at, texts: null }];

let words: () => Response | Promise<Response>;
let asked: Record<string, unknown>[] = [];
const event = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const wordsBody = (over = {}) => ({ project_id: "1", lang: "gu", graded_at: PAYLOAD.graded_at, texts: TEXTS, ...over });
const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
  if (String(url).includes("/ask/words/")) return words();
  asked.push(JSON.parse(String(init!.body)) as Record<string, unknown>);
  return new Response(event("statement", { kind: "general", label: null, text: "ડેમો જવાબ", project_id: null, sources: [] }) + event("done", { outcome: "answered", thread: "t", project_id: "1", notice: null }), { headers: { "content-type": "text/event-stream" } });
});
const shell = () => document.querySelector(".ask-shell")!;
const toGujarati = async () => userEvent.click(screen.getAllByRole("button", { name: "ગુજરાતી" })[0]!);

beforeEach(() => {
  forgetLanguage();
  asked = [];
  words = () => Response.json(wordsBody());
  fetchMock.mockClear();
  vi.stubGlobal("fetch", asideUsage(fetchMock));
  vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
  provider = createFg1DataProvider({
    fixtureMode: false,
    api: {
      getIndex: async () => createMockPublicIndex([createMockIndexRow({ id: "1", n: "DEMO Heights", t: [] })]),
      getGrade: async () => createMockGradeResponse(PAYLOAD),
      getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
    },
  });
  window.sessionStorage.clear();
  resetVisit();
  document.cookie = "crux-lang=; Max-Age=0; Path=/";
  window.history.replaceState({}, "", "/p/1");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("the language switch", () => {
  it("changes words and stored sentences together, keeps the typed text, and remembers the choice", async () => {
    render(<ChatEnglish typedQuestions initial={initial} records={records} />);
    expect(shell()).toHaveAttribute("lang", "en");
    expect(screen.getByText("DEMO pace is behind")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox", { name: /Ask/ }), "half a question");
    let answer!: (response: Response) => void;
    words = () => new Promise((resolve) => { answer = resolve; });
    await toGujarati();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(shell()).toHaveAttribute("lang", "en"); // Not half and half while the sentences are on their way.
    answer(Response.json(wordsBody()));
    expect(await screen.findByText("ડેમો કામ પાછળ છે")).toBeInTheDocument();
    expect(shell()).toHaveAttribute("lang", "gu");
    expect(screen.queryByText("DEMO pace is behind")).toBeNull();
    expect(document.querySelector("#search textarea")).toHaveValue("half a question");
    expect(screen.queryByText("ખોટું નામ")).toBeNull(); // A project's name is never translated.
    expect(screen.getAllByText("DEMO Heights").length).toBeGreaterThan(0);
    expect(document.cookie).toContain("crux-lang=gu");
    await userEvent.click(screen.getAllByRole("button", { name: "English" })[0]!);
    expect(await screen.findByText("DEMO pace is behind")).toBeInTheDocument();
    expect(document.cookie).toContain("crux-lang=en");
  });

  it("keeps the English sentence when the service has none, and still changes the page", async () => {
    words = () => new Response("{}", { status: 503 });
    render(<ChatEnglish typedQuestions initial={initial} records={records} />);
    await toGujarati();
    await waitFor(() => expect(shell()).toHaveAttribute("lang", "gu"));
    expect(screen.getByText("DEMO pace is behind")).toBeInTheDocument();
  });

  it("is Gujarati from the first paint on a Gujarati page, and asks in Gujarati", async () => {
    render(<ChatGujarati typedQuestions initial={initial} records={[{ ...records[0]!, texts: TEXTS }]} />);
    expect(shell()).toHaveAttribute("lang", "gu");
    expect(screen.getByText("ડેમો કામ પાછળ છે")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.type(document.querySelector("#search textarea")!, "Is the work late?{Enter}");
    await waitFor(() => expect(asked[0]).toMatchObject({ lang: "gu" }));
  });

  it("answers Gujarati in Gujarati on an English screen, and offers to change without changing", async () => {
    render(<ChatEnglish typedQuestions initial={initial} records={records} />);
    await userEvent.type(screen.getByRole("textbox", { name: /Ask/ }), "શું કામ મોડું છે?{Enter}");
    const offer = await screen.findByRole("button", { name: "ગુજરાતીમાં જુઓ" });
    expect(asked[0]).toMatchObject({ lang: "gu" });
    expect(shell()).toHaveAttribute("lang", "en");
    await userEvent.click(offer);
    await waitFor(() => expect(shell()).toHaveAttribute("lang", "gu"));
    expect(shell()).toHaveTextContent("ડેમો જવાબ");
    expect(screen.queryByRole("button", { name: "ગુજરાતીમાં જુઓ" })).toBeNull();
  });
});

describe("stored sentences", () => {
  it("belong to one grade: another grade's are asked for again and never borrowed", async () => {
    let count = 0;
    words = () => Response.json(wordsBody({ graded_at: count++ === 0 ? "2020-01-01T00:00:00Z" : PAYLOAD.graded_at }));
    await loadTexts("1", PAYLOAD.graded_at, "gu");
    expect(count).toBe(2);
    expect(textsFor("1", PAYLOAD.graded_at, "gu")).toMatchObject({ "DEMO why": "ડેમો કારણ" });
    expect(textsFor("1", "2021-01-01T00:00:00Z", "gu")).toBeNull();
    expect(textsFor("1", PAYLOAD.graded_at, "en")).toBeNull();
  });
  it("are refused in any other shape", () => {
    for (const body of [null, "x", wordsBody({ project_id: "2" }), wordsBody({ lang: "hi" }), wordsBody({ texts: null })]) expect(parseTexts(body, "1")).toBeNull();
    expect(parseTexts(wordsBody({ texts: { a: 1, b: "બ", c: " " } }), "1")?.texts).toEqual({ b: "બ" });
  });
});

describe("Gujarati text", () => {
  it("is searched with its vowel signs, and split after a full stop", () => {
    expect(normalizeSearchText("શું કામ મોડું છે?")).toBe("શું કામ મોડું છે");
    expect(leadAndRest("કામ પાછળ છે. બે માળ બાકી.")).toEqual(["કામ પાછળ છે.", "બે માળ બાકી."]);
    expect(gu.home.lines).toHaveLength(HOME_LINES);
  });
});

describe("which page is sent", () => {
  type Rule = { source: string; destination: string; has: { type: string; key: string; value: string }[]; missing?: { key: string }[] };
  const rules = async () => ((await (config("phase-production-build") as { rewrites: () => Promise<unknown> }).rewrites()) as { beforeFiles: Rule[] }).beforeFiles;

  it("is chosen by the cookie, then by the browser's languages, only while the chat is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "0");
    expect(await rules()).toEqual([]);
    vi.stubEnv("NEXT_PUBLIC_CRUX_CHAT", "1");
    const found = await rules();
    expect(new Set(found.map((rule) => rule.destination))).toEqual(new Set(["/gu/ask", "/gu/ask/:view", "/gu/ask/chats/:id", "/gu/ask/reports", "/gu/ask/reports/:id", "/gu/ask/settings", "/gu/p/:id"]));
    const browser = found.find((rule) => rule.has[0]!.type === "header")!;
    expect(browser.missing).toMatchObject([{ key: "crux-lang" }]);
    const lists = new RegExp(`^${browser.has[0]!.value}$`);
    for (const yes of ["gu", "gu-IN,en;q=0.8", "en-GB,en;q=0.9,gu;q=0.7", "hi, GU-in;q=0.5"]) expect(yes, yes).toMatch(lists);
    for (const no of ["en-GB,en;q=0.9", "hi-IN", "gub", "en,gug;q=0.3", "en-gu"]) expect(no, no).not.toMatch(lists);
  });
});

describe("what a visitor downloads", () => {
  /** Every file reached from one by plain imports. Types and `import()` are not part of the first download. */
  function reached(from: string, seen = new Set<string>()): Set<string> {
    if (seen.has(from)) return seen;
    seen.add(from);
    for (const [, target] of readFileSync(from, "utf8").matchAll(/^(?:import|export)\s+(?!type\b)(?:[^;"']*?\sfrom\s+)?["']([^"']+)["']/gm)) {
      if (!/^(?:@\/|\.)/.test(target!)) continue;
      const path = target!.startsWith("@/") ? join("src", target!.slice(2)) : resolve(dirname(from), target!);
      const file = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => resolve(`${path}${end}`)).find((name) => /\.tsx?$/.test(name) && existsSync(name));
      if (file) reached(file, seen);
    }
    return seen;
  }
  const words = (tag: string) => resolve(`src/lib/ask/words/${tag}.ts`);

  it("is one language only", () => {
    const [english, gujarati] = ["ChatEnglish", "ChatGujarati"].map((name) => reached(resolve(`src/components/ask/${name}.tsx`)));
    expect(english!.size).toBeGreaterThan(40);
    expect([english!.has(words("en")), english!.has(words("gu"))]).toEqual([true, false]);
    expect([gujarati!.has(words("en")), gujarati!.has(words("gu"))]).toEqual([false, true]);
  });
});
