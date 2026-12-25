import { StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/lib/ask/words/en";
import { InEnglish } from "./InEnglish";
import { HomeLine, nextHomeLine } from "./HomeLine";

const { lines } = en.home;

describe("HomeLine", () => {
  beforeEach(() => sessionStorage.clear());

  it("never repeats the last line and can reach every other one", () => {
    for (const last of lines.keys()) {
      const seen = new Set(Array.from({ length: 100 }, (_, i) => nextHomeLine([last], lines.length, i / 100)));
      expect(seen.has(last)).toBe(false);
      expect(seen.size).toBe(lines.length - 1);
    }
  });

  it("shows a different line after every refresh, also in strict mode", async () => {
    let last = "";
    for (let i = 0; i < 25; i += 1) {
      vi.resetModules(); // a refresh loads the module again; the tab's storage stays
      const fresh = await import("./HomeLine");
      const { InEnglish: English } = await import("./InEnglish");
      const page = render(<StrictMode><English><fresh.HomeLine /></English></StrictMode>);
      const line = screen.getByRole("heading", { level: 1 }).textContent ?? "";
      expect(lines).toContain(line);
      expect(line).not.toBe(last);
      last = line;
      page.unmount();
    }
  });

  it("sends an unseen line from the server, so none is seen to change", () => {
    expect(renderToString(<InEnglish><HomeLine /></InEnglish>)).toContain("opacity-0");
  });
});
