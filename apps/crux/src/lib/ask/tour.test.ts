import { beforeEach, describe, expect, it, vi } from "vitest";
import { placeCard, type Box } from "@/components/ask/tour/place";
import { forgetTour, goesBack, markTourSeen, stepFor, tourSeen } from "./tour";

describe("the first-time guide", () => {
  beforeEach(() => forgetTour());

  it("remembers on this device that it was shown", () => {
    expect(tourSeen()).toBe(false);
    markTourSeen();
    expect(tourSeen()).toBe(true);
    expect(window.localStorage.getItem("crux-tour")).toBe("1");
  });

  it("is not shown twice on one page when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(tourSeen()).toBe(false);
    markTourSeen();
    expect(tourSeen()).toBe(true);
  });

  it("follows the chat wherever it goes", () => {
    expect(stepFor("welcome", "home", false)).toBe("welcome");
    expect(stepFor("pick", "reading", false)).toBe("reading");
    expect(stepFor("reading", "grade", true)).toBe("grade");
    expect(stepFor("why", "answer", true)).toBe("source");
    expect(stepFor("grade", "home", true)).toBe("pick");
    expect(stepFor("yours", "home", true)).toBe("yours");
    expect(stepFor("yours", "answer", true)).toBe("source");
  });

  it("does not point at a letter that is not there", () => {
    expect(stepFor("reading", "grade", false)).toBe("why");
  });

  it("waits through a failure, and leaves when the chat is about something else", () => {
    expect(stepFor("reading", "failed", false)).toBe("reading");
    expect(stepFor("reading", "other", false)).toBeNull();
    expect(stepFor("grade", "away", true)).toBeNull();
  });

  it("knows which way a step goes", () => {
    expect(goesBack("source", "grade")).toBe(true);
    expect(goesBack("grade", "why")).toBe(false);
  });
});

describe("where the card goes", () => {
  const screens: Box[] = [
    { x: 0, y: 0, w: 320, h: 568 }, { x: 0, y: 0, w: 390, h: 844 }, { x: 0, y: 0, w: 844, h: 390 }, { x: 0, y: 0, w: 1366, h: 768 }, { x: 0, y: 120, w: 390, h: 300 },
  ];
  it("never leaves the screen", () => {
    for (const view of screens) for (const h of [120, 330, 700]) for (let x = -40; x < view.w; x += 90) for (let y = -40; y < view.y + view.h; y += 70) {
      const card = placeCard({ x, y, w: 150, h: 60 }, { w: 372, h }, view);
      expect(card.x).toBeGreaterThanOrEqual(view.x);
      expect(card.y).toBeGreaterThanOrEqual(view.y);
      expect(card.x + card.w).toBeLessThanOrEqual(view.x + view.w);
      expect(card.y + card.h).toBeLessThanOrEqual(view.y + view.h);
    }
  });
  it("goes under what it points at, and over it at the foot of the screen", () => {
    const view = screens[1]!;
    expect(placeCard({ x: 20, y: 300, w: 100, h: 44 }, { w: 372, h: 200 }, view).y).toBe(358);
    expect(placeCard({ x: 20, y: 700, w: 100, h: 44 }, { w: 372, h: 200 }, view).y).toBe(486);
  });
});
