import { describe, expect, it } from "vitest";
import { returnPathFrom, safeReturnPath, withReturn } from "./return-path";

describe("the return path after signing in", () => {
  it.each(["/p/13413", "/ask", "/ask/compare", "/ask?x=1#top"])("accepts %s", (path) => {
    expect(safeReturnPath(path)).toBe(path);
    expect(returnPathFrom(withReturn("/signin", path).slice("/signin".length))).toBe(path);
  });

  it.each([
    "https://evil.example", "//evil.example", "/\\evil.example", "\\\\evil.example", "/.//evil.example", "/x/..//evil.example",
    "javascript:alert(1)", "/\t/evil.example", "/\n/evil.example", " /ask", "ask", "", "/signin", "/signup?x=1", "/a/../forgot-password", `/${"a".repeat(400)}`,
  ])("refuses %j", (path) => {
    expect(safeReturnPath(path)).toBeNull();
    expect(withReturn("/signup", path)).toBe("/signup");
  });

  it("refuses an encoded outside address in the query string", () => {
    expect(returnPathFrom("?return_to=%2F%2Fevil.example")).toBeNull();
    expect(returnPathFrom("?return_to=https%3A%2F%2Fevil.example")).toBeNull();
    expect(returnPathFrom("")).toBeNull();
  });
});
