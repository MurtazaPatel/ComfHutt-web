import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readChoice, setChoice, watchChoice } from "./choice";

const browserSays = (name: "doNotTrack" | "globalPrivacyControl", value: unknown) => Object.defineProperty(navigator, name, { configurable: true, value });

describe("the visitor's choice", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => { browserSays("doNotTrack", null); browserSays("globalPrivacyControl", undefined); vi.restoreAllMocks(); });

  it("is null with no answer or a strange one", () => {
    expect(readChoice()).toBeNull();
    localStorage.setItem("crux.behaviour.v1", "maybe");
    expect(readChoice()).toBeNull();
  });

  it("keeps yes and no, and null asks again", () => {
    for (const choice of ["yes", "no", null] as const) {
      setChoice(choice);
      expect(readChoice()).toBe(choice);
    }
  });

  it.each([["doNotTrack", "1"], ["globalPrivacyControl", true]] as const)("is no for %s without asking", (name, value) => {
    setChoice("yes");
    browserSays(name, value);
    expect(readChoice()).toBe("no");
    localStorage.clear();
    expect(readChoice()).toBe("no");
  });

  it("is no when storage is broken", () => {
    const broken = () => { throw new Error("blocked"); };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(broken);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(broken);
    expect(() => setChoice("yes")).not.toThrow();
    expect(readChoice()).toBe("no");
  });

  it("tells this tab and hears other tabs until unsubscribed", () => {
    const changed = vi.fn(), stop = watchChoice(changed);
    setChoice("yes");
    window.dispatchEvent(new StorageEvent("storage", { key: "crux.behaviour.v1" }));
    expect(changed).toHaveBeenCalledTimes(2);
    stop();
    setChoice("no");
    window.dispatchEvent(new StorageEvent("storage"));
    expect(changed).toHaveBeenCalledTimes(2);
  });
});
