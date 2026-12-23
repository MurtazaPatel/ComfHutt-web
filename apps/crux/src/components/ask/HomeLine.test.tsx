import { StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HOME_LINES, HomeLine, nextHomeLine } from "./HomeLine";

describe("HomeLine", () => {
  beforeEach(() => sessionStorage.clear());

  it("never repeats the last line and can reach every other one", () => {
    for (const last of HOME_LINES) {
      const seen = new Set(Array.from({ length: 100 }, (_, i) => nextHomeLine([last], i / 100)));
      expect(seen.has(last)).toBe(false);
      expect(seen.size).toBe(HOME_LINES.length - 1);
    }
  });

  it("shows a different line after every refresh, also in strict mode", async () => {
    let last = "";
    for (let i = 0; i < 25; i += 1) {
      vi.resetModules(); // a refresh loads the module again; the tab's storage stays
      const fresh = await import("./HomeLine");
      const page = render(<StrictMode><fresh.HomeLine /></StrictMode>);
      const line = screen.getByRole("heading", { level: 1 }).textContent ?? "";
      expect(HOME_LINES).toContain(line);
      expect(line).not.toBe(last);
      last = line;
      page.unmount();
    }
  });

  it("sends an unseen line from the server, so none is seen to change", () => {
    expect(renderToString(<HomeLine />)).toContain("opacity-0");
  });
});
