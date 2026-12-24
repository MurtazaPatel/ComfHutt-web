import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBrowserStore } from "@/lib/ask/kept";
import { peekPending } from "@/lib/ask/pending";
import { resetVisit } from "@/lib/ask/visit";
import { markSigningIn } from "@/lib/auth/account-cookie";
import { createMockGradePayload, createMockGradeResponse, createMockPublicIndex } from "@/lib/fg1/factories";
import { createFg1DataProvider } from "@/lib/fg1/provider";
import { service } from "@/test/clerk";
import AskChat from "./AskChat";

vi.mock("@clerk/nextjs", () => import("@/test/clerk"));
vi.mock("@/lib/fg1/analytics", () => ({ trackEvent: vi.fn(), trackPageView: vi.fn() }));
let provider = createFg1DataProvider();
vi.mock("@/lib/fg1/provider", async (original) => ({ ...(await original<typeof import("@/lib/fg1/provider")>()), getFg1DataProvider: () => provider }));

const base = createMockGradePayload();
const PAYLOAD = { ...base, project: { ...base.project, project_id: "1", name: "DEMO Heights" } };
const initial = { projectId: "1", result: { kind: "graded" as const, payload: PAYLOAD } };
const ref = (id: string, name: string) => ({ id, name, builder: "DEMO", area: "DEMO" });
const main = () => within(screen.getByRole("main"));
const written = (text: string) => screen.getByText((_text, node) => node?.tagName === "P" && node.textContent === text);
const signInLink = () => main().queryByRole("link", { name: "Sign in" });

beforeEach(async () => {
  provider = createFg1DataProvider({ fixtureMode: false, api: {
    getIndex: async () => createMockPublicIndex([]), getGrade: async () => createMockGradeResponse(PAYLOAD),
    getStats: async () => { throw new Error("unused"); }, getCityCounts: async () => [],
  } });
  sessionStorage.clear();
  localStorage.clear();
  resetVisit();
  service.reset();
  window.history.replaceState({}, "", "/ask/saved");
  await createBrowserStore("user_a").save([ref("1", "DEMO of A")]);
  await createBrowserStore("user_b").save([ref("2", "DEMO of B")]);
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("the sign-in service beside the chat", () => {
  it("empties the list at once when another tab signs out", async () => {
    service.signedIn("user_a");
    render(<AskChat initialView="saved" />);
    expect(await main().findByText("DEMO of A")).toBeInTheDocument();
    act(() => service.elsewhere(null));
    expect(document.body).not.toHaveTextContent("DEMO of A");
    expect(signInLink()).toBeInTheDocument();
  });

  it("never shows one account's list under another that signed in elsewhere", async () => {
    service.signedIn("user_a");
    render(<AskChat initialView="saved" />);
    expect(await main().findByText("DEMO of A")).toBeInTheDocument();
    const seen: string[] = [];
    const watch = new MutationObserver(() => seen.push(document.body.textContent ?? ""));
    watch.observe(document.body, { subtree: true, childList: true, characterData: true });
    act(() => service.elsewhere("user_b"));
    expect(document.body).not.toHaveTextContent("DEMO of A"); // before the service has answered
    expect(await main().findByText("DEMO of B")).toBeInTheDocument();
    watch.disconnect();
    expect(seen.some((text) => text.includes("DEMO of A"))).toBe(false);
  });

  it("does not trust what the service remembers from an earlier page", async () => {
    service.signedIn("user_a");
    service.alreadyRunning();
    service.elsewhere("user_b"); // changed while no page of the chat was open
    render(<AskChat initialView="saved" />);
    expect(await main().findByText("DEMO of B")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("DEMO of A");
  });

  it("loads the service for someone back from Google, whose cookie is not there yet", async () => {
    markSigningIn();
    service.knows("user_a");
    render(<AskChat initialView="saved" />);
    expect(await main().findByText("DEMO of A")).toBeInTheDocument();
  });

  it("offers signing in when they came back from Google without an account", async () => {
    markSigningIn();
    render(<AskChat initialView="saved" />);
    await waitFor(() => expect(signInLink()).toBeInTheDocument());
  });

  it("offers signing in when the service never answers", async () => {
    service.signedIn("user_a");
    service.loading();
    render(<AskChat initialView="saved" />);
    expect(signInLink()).toBeNull();
    await waitFor(() => expect(signInLink()).toBeInTheDocument(), { timeout: 8000 });
    expect(document.body).not.toHaveTextContent("DEMO of A");
  });

  it("saves a project tapped before the service was ready, without asking to sign in", async () => {
    await createBrowserStore("user_a").remove("1");
    service.signedIn("user_a");
    service.loading();
    window.history.replaceState({}, "", "/p/1");
    render(<AskChat initial={initial} />);
    await userEvent.click(screen.getByRole("button", { name: /^Save/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(peekPending()?.action).toBe("save");
    await act(async () => { service.arrives(); });
    expect(await screen.findByText("Saved DEMO Heights on this device.")).toBeInTheDocument();
    expect(createBrowserStore("user_a").get().projects.map(({ id }) => id)).toContain("1");
  });

  it("signs out from the menu and leaves nothing behind", async () => {
    service.signedIn("user_a");
    render(<AskChat initialView="saved" />);
    expect(await main().findByText("DEMO of A")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(signInLink()).toBeInTheDocument());
    expect(document.body).not.toHaveTextContent("DEMO of A");
  });

  it("arrives in the middle of an answer without losing, repeating or restarting anything", async () => {
    let writer!: ReadableStreamDefaultController<Uint8Array>;
    const send = vi.fn(async () => new Response(new ReadableStream<Uint8Array>({ start: (controller) => { writer = controller; } }), { headers: { "content-type": "text/event-stream" } }));
    vi.stubGlobal("fetch", send);
    vi.stubEnv("NEXT_PUBLIC_API_URL", "/api");
    const event = (name: string, data: unknown) => act(async () => { writer.enqueue(new TextEncoder().encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`)); await new Promise((resolve) => setTimeout(resolve, 0)); });
    const line = (text: string) => ({ kind: "general", label: null, text, project_id: null, sources: [] });

    service.signedIn("user_a");
    service.loading();
    window.history.replaceState({}, "", "/p/1");
    render(<AskChat typedQuestions initial={initial} />);
    const box = screen.getByRole("textbox", { name: /Ask/ });
    await userEvent.type(box, "Is the work late?{Enter}");
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    await event("statement", line("DEMO first line."));
    await userEvent.type(box, "half a thought");
    const answer = written("DEMO first line.");

    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
    await act(async () => { service.arrives(); });
    expect(await screen.findByRole("button", { name: "Sign out" }, { timeout: 5000 })).toBeInTheDocument();
    // The same piece of the page, not a new copy of it.
    expect(written("DEMO first line.")).toBe(answer);
    expect(screen.getByRole("textbox", { name: /Ask/ })).toBe(box);
    expect(box).toHaveValue("half a thought");

    await event("statement", line("DEMO second line."));
    await event("done", { outcome: "answered", thread: "t", project_id: "1", notice: null });
    expect(written("DEMO second line.")).toBeInTheDocument();
    expect(document.body.textContent?.split("DEMO first line.")).toHaveLength(2);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
