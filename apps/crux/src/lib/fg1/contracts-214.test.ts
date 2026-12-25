import { describe, expect, it } from "vitest";
import { createMockGradePayload } from "./factories";
import { parseGradePayload } from "./validation";

describe("contracts 2.1.4 compatibility", () => {
  it("accepts attribution lines and normalises check status to state", () => {
    const base = createMockGradePayload();
    const checks = base.checks.map(({ state, ...check }) => ({ ...check, status: state }));
    const parsed = parseGradePayload({
      ...base,
      contracts_version: "2.1.4",
      attribution: ["Source: GujRERA public records", "Includes data from Google Maps"],
      checks,
    });
    expect(parsed.attribution).toEqual(["Source: GujRERA public records", "Includes data from Google Maps"]);
    expect(parsed.checks.map((check) => check.state)).toEqual(base.checks.map((check) => check.state));
  });

  it("rejects conflicting state and status rather than choosing one", () => {
    const base = createMockGradePayload();
    expect(() => parseGradePayload({
      ...base,
      checks: base.checks.map((check, index) => index === 0 ? { ...check, status: "coming_soon" } : check),
    })).toThrow("Invalid public grade payload");
  });
});
