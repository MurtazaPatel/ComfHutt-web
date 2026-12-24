import { describe, expect, it } from "vitest";
import { formatCarpet, formatDate } from "@/components/fg1/format";

describe("dates and sizes", () => {
  it("shows a moment as the day it was in India, and a plain date as itself", () => {
    expect(formatDate("2026-11-11T18:31:18.521Z")).toBe("12 Nov 2026");
    expect(formatDate("2026-11-11T18:29:00Z")).toBe("11 Nov 2026");
    expect(formatDate("2029-04-30")).toBe("30 Apr 2029");
  });
  it("shows one carpet figure when every home is the same size", () => {
    expect(formatCarpet({ min: 1124, max: 1124 })).toBe("1,124 sq ft");
    expect(formatCarpet({ min: 1124, max: 1380 })).toBe("1,124–1,380 sq ft");
  });
});
