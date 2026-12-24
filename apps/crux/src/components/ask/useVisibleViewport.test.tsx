import { render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVisibleViewport } from "./useVisibleViewport";

/** The browser: how tall the page is (100dvh), and how much of it can be seen. */
let page = 900;
const viewport = Object.assign(new EventTarget(), { height: 900, offsetTop: 0, scale: 1 });
const see = (height: number, tell = true) => { viewport.height = height; if (tell) viewport.dispatchEvent(new Event("resize")); };

function Screen({ active = true }: { active?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useVisibleViewport(ref, active);
  return <div ref={ref} data-testid="screen" />;
}
const written = (element: HTMLElement) => [element.style.getPropertyValue("--ask-height"), element.style.getPropertyValue("--ask-top")];

beforeEach(() => {
  page = 900;
  Object.assign(viewport, { height: 900, offsetTop: 0, scale: 1 });
  vi.stubGlobal("visualViewport", viewport);
  // As in the page: the height written down if there is one, and otherwise 100dvh.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function measure(this: HTMLElement) {
    return { height: parseFloat(this.style.getPropertyValue("--ask-height")) || page } as DOMRect;
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("the height of the chat", () => {
  it("is left to CSS while nothing covers the page, even when the browser changes size without saying so", () => {
    const { getByTestId } = render(<Screen />);
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
    page = 812;
    see(812, false);
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
    see(811.5);
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
  });

  it("follows a keyboard that covers the page, and is given back afterwards", () => {
    const { getByTestId, rerender } = render(<Screen />);
    viewport.offsetTop = 20;
    see(600);
    expect(written(getByTestId("screen"))).toEqual(["600px", "20px"]);
    see(560);
    expect(written(getByTestId("screen"))[0]).toBe("560px");
    see(900);
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
    see(600);
    rerender(<Screen active={false} />);
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
  });

  it("recovers at the next word from the browser when one was missed", () => {
    const { getByTestId } = render(<Screen />);
    see(600);
    see(900, false);
    viewport.dispatchEvent(new Event("scroll"));
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
  });

  it("is not changed by zooming in", () => {
    const { getByTestId } = render(<Screen />);
    viewport.scale = 2;
    see(450);
    expect(written(getByTestId("screen"))).toEqual(["", ""]);
  });
});
