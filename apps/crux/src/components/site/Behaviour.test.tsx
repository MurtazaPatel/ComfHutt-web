import { isValidElement, type ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startWatching, stopWatching } from "@/lib/behaviour/tool";
import Behaviour, { BehaviourLink } from "./Behaviour";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("next/font/google", () => ({ Inter: () => ({}), JetBrains_Mono: () => ({}), Instrument_Serif: () => ({}) }));
vi.mock("@/lib/behaviour/tool", () => ({ startWatching: vi.fn(), stopWatching: vi.fn(), pageChanged: vi.fn() }));
const start = vi.mocked(startWatching), stop = vi.mocked(stopWatching);
const button = (name: string) => screen.getByRole("button", { name });

describe("Behaviour", () => {
  beforeEach(() => { localStorage.clear(); start.mockReset().mockResolvedValue(); stop.mockReset(); });
  afterEach(() => vi.unstubAllEnvs());

  it("shows nothing and starts once for a new visitor", () => {
    const { container } = render(<Behaviour />);
    expect(container).toBeEmptyDOMElement();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("never starts in a browser our team marked", () => {
    localStorage.setItem("crux.team", "1");
    render(<Behaviour />);
    expect(start).not.toHaveBeenCalled();
  });

  it("the footer link stops the tool, is remembered, and can start it again", () => {
    const page = render(<><Behaviour /><BehaviourLink /></>);
    fireEvent.click(button("Turn off usage tracking"));
    expect(stop).toHaveBeenCalledTimes(1);
    page.unmount();
    start.mockClear();
    render(<><Behaviour /><BehaviourLink /></>);
    expect(start).not.toHaveBeenCalled();
    fireEvent.click(button("Turn on usage tracking"));
    expect(start).toHaveBeenCalledTimes(1);
  });

  it.each([["doNotTrack", "1"], ["globalPrivacyControl", true]] as const)("never starts when the browser says %s", (name, value) => {
    Object.defineProperty(navigator, name, { value, configurable: true });
    render(<Behaviour />);
    expect(start).not.toHaveBeenCalled();
    Reflect.deleteProperty(navigator, name);
  });

  // stopWatching removes the tool's stored random number, which is meant to stay until the visitor switches it off.
  it("does not stop the tool when a page loads for someone who did not switch it off", async () => {
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<Behaviour />);
    const root = await act(async () => hydrateRoot(container, <Behaviour />));
    expect(start).toHaveBeenCalledTimes(1);
    expect(stop).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });

  // The setting is read by the layout and the footer, which are what put the two on a page.
  it.each([[undefined, false], ["1", true]] as const)("with the setting %s, puts the tool and the link on a page: %s", async (flag, on) => {
    vi.stubEnv("NEXT_PUBLIC_CRUX_BEHAVIOUR", flag);
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.resetModules();
    const { default: RootLayout } = await import("@/app/layout");
    const { default: Tool } = await import("./Behaviour");
    const { default: Footer } = await import("@/components/landing/FooterCTA");
    const has = (node: ReactNode): boolean => Array.isArray(node) ? node.some(has)
      : isValidElement<{ children?: ReactNode }>(node) && (node.type === Tool || has(node.props.children));
    expect(has(RootLayout({ children: null }))).toBe(on);
    render(<Footer />);
    expect(screen.queryByRole("button", { name: "Turn off usage tracking" }) !== null).toBe(on);
  });
});
