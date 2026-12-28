import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { forgetLanguage } from "./src/lib/ask/language";
import { markTourSeen } from "./src/lib/ask/tour";
import { forgetTexts } from "./src/lib/ask/texts";
import { en } from "./src/lib/ask/words/en";

// Next's builder turns this import into class names; outside a build it is no function.
vi.mock("next/font/local", () => ({ default: () => ({ className: "", variable: "", style: { fontFamily: "" } }) }));

afterEach(() => cleanup());
// As on a page made in English. Tests of the other language say so themselves.
beforeEach(() => { forgetTexts(); forgetLanguage(en); });
// The first-time guide opens by itself on a new device. Only its own tests are about one.
// Remembered for the page only: storage starts empty, as the other tests expect.
beforeEach(() => { markTourSeen(); window.localStorage.removeItem("crux-tour"); });

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

class ObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(window, "ResizeObserver", { writable: true, value: ObserverMock });
Object.defineProperty(window, "IntersectionObserver", { writable: true, value: ObserverMock });
Object.defineProperty(Element.prototype, "scrollIntoView", { writable: true, value: vi.fn() });

// jsdom has <dialog> but not its methods. This is the part the app relies on: open, close, and the close event.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  if (!this.hasAttribute("open")) return;
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};
