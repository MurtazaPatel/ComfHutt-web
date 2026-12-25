import { isValidElement, type ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetLanguage } from "@/lib/ask/language";
import { gu } from "@/lib/ask/words/gu";
import { startWatching, stopWatching } from "@/lib/behaviour/tool";
import Behaviour, { BehaviourLink } from "./Behaviour";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("next/font/google", () => ({ Inter: () => ({}), JetBrains_Mono: () => ({}), Instrument_Serif: () => ({}) }));
vi.mock("@/lib/behaviour/tool", () => ({ startWatching: vi.fn(), stopWatching: vi.fn(), pageChanged: vi.fn() }));
const start = vi.mocked(startWatching), stop = vi.mocked(stopWatching);
const question = () => screen.queryByRole("heading", { name: "May we see how you use CRUX?" });
const button = (name: string) => screen.getByRole("button", { name });

describe("Behaviour", () => {
  beforeEach(() => { path = "/"; localStorage.clear(); start.mockReset().mockResolvedValue(); stop.mockReset(); });
  afterEach(() => vi.unstubAllEnvs());

  it("asks on / and not on private pages", () => {
    for (const [at, asks] of [["/", true], ["/signin", false], ["/ask/settings", false]] as const) {
      path = at;
      const page = render(<Behaviour />);
      expect(question() !== null, at).toBe(asks);
      page.unmount();
    }
  });

  it("offers two buttons of the same class, and starts nothing before an answer or after No", () => {
    render(<Behaviour />);
    expect(button("Yes").className).toBe(button("No").className);
    expect(start).not.toHaveBeenCalled();
    fireEvent.click(button("No"));
    expect(question()).toBeNull();
    expect(start).not.toHaveBeenCalled();
  });

  it("starts once on Yes, and the footer link asks again and stops the tool", () => {
    render(<><Behaviour /><BehaviourLink /></>);
    fireEvent.click(button("Yes"));
    expect(start).toHaveBeenCalledTimes(1);
    expect(question()).toBeNull();
    stop.mockClear();
    fireEvent.click(button("How we see the site used"));
    expect(question()).not.toBeNull();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledTimes(1);
  });

  // stopWatching removes the tool's stored random number, which is meant to stay until the visitor says no.
  it("does not stop the tool when a page loads for someone who said yes", async () => {
    localStorage.setItem("crux.behaviour.v1", "yes");
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<Behaviour />);
    const root = await act(async () => hydrateRoot(container, <Behaviour />));
    expect(start).toHaveBeenCalledTimes(1);
    expect(stop).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });

  it("speaks Gujarati when that language is active", () => {
    forgetLanguage(gu);
    render(<Behaviour />);
    expect(screen.getByRole("heading", { name: "તમે CRUX કેવી રીતે વાપરો છો એ અમે જોઈ શકીએ?" })).toBeInTheDocument();
    expect(button("હા")).toBeInTheDocument();
    expect(button("ના")).toBeInTheDocument();
  });

  // The setting is read by the layout and the footer, which are what put the two on a page.
  it.each([[undefined, false], ["1", true]] as const)("with the setting %s, puts the question and the link on a page: %s", async (flag, on) => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_BEHAVIOUR", flag);
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.resetModules();
    const { default: RootLayout } = await import("@/app/layout");
    const { default: Question } = await import("./Behaviour");
    const { default: Footer } = await import("@/components/landing/FooterCTA");
    const has = (node: ReactNode): boolean => Array.isArray(node) ? node.some(has)
      : isValidElement<{ children?: ReactNode }>(node) && (node.type === Question || has(node.props.children));
    expect(has(RootLayout({ children: null }))).toBe(on);
    render(<Footer />);
    expect(screen.queryByRole("button", { name: "How we see the site used" }) !== null).toBe(on);
  });
});
