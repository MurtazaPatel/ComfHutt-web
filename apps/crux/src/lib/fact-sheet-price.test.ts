import { describe, expect, it } from "vitest";
import { explainPrice } from "./fact-sheet-price";

const unsold = (per_sqft: number) => ({ per_sqft, as_of: "2026-10-07", basis: "unbooked" as const });

// The price sentences of the six graded projects, as stored on 28 Dec 2026.
const LIVE: [string, string, number, string][] = [
  ["17012", "The declared overall price is 3878.44 per square foot.", 4258,
    "The average declared price is ₹3,878 per sq ft over all homes, sold and unsold. For unsold homes only, it is ₹4,258."],
  ["19180", "The declared overall price is 4585.36 per square foot.", 4423,
    "The average declared price is ₹4,585 per sq ft over all homes, sold and unsold. For unsold homes only, it is ₹4,423."],
  ["19681", "The overall declared price is 4628.76 per square foot.", 4627,
    "The average declared price is ₹4,629 per sq ft over all homes, sold and unsold. For unsold homes only, it is ₹4,627."],
  ["13413", "The declared overall price per square foot is 10328.58.", 10420,
    "The average declared price is ₹10,329 per sq ft over all homes, sold and unsold. For unsold homes only, it is ₹10,420."],
  ["20102", "Declared prices include Rs. 6131.87 per sq ft overall, with Residential at Rs. 5845.79 per sq ft and Shop at Rs. 11297.97 per sq ft.", 6196,
    "The average declared price is ₹6,132 per sq ft over all homes and shops, sold and unsold (homes ₹5,846, shops ₹11,298). For unsold homes and shops only, it is ₹6,196."],
  ["17090", "The declared overall price per square foot is 5794.66, with residential at 5783.65 per square foot and shop at 6063.62 per square foot.", 6041,
    "The average declared price is ₹5,795 per sq ft over all homes and shops, sold and unsold (homes ₹5,784, shops ₹6,064). For unsold homes and shops only, it is ₹6,041."],
];

describe("explainPrice", () => {
  it.each(LIVE)("%s names both prices and keeps the text around them", (_id, stored, price, shown) => {
    expect(explainPrice(`Progress was 72.2 percent. ${stored} The developer is a firm.`, unsold(price)))
      .toBe(`Progress was 72.2 percent. ${shown} The developer is a firm.`);
    expect(explainPrice(stored, unsold(price))).toBe(shown);
  });

  it("says homes when the grade price leaves the shops out", () => {
    expect(explainPrice(LIVE[4][1], { ...unsold(5900), covers: "homes" })).toBe(
      "The average declared price is ₹6,132 per sq ft over all homes and shops, sold and unsold (homes ₹5,846, shops ₹11,298). For unsold homes only, it is ₹5,900.");
  });

  const text = "The declared overall price is 3878.44 per square foot.";
  it("leaves the sheet as stored when there is no unsold price", () => {
    expect(explainPrice(text, null)).toBe(text);
    expect(explainPrice(text, { ...unsold(4258), basis: "sold_out_booked" })).toBe(text);
  });

  it.each([
    "The declared price is about 3900 rupees.",
    "The declared overall price is 3878.44 per square foot, with office at 5000 per square foot.",
    "The declared overall price is 3878.44 per square metre.",
    // "Overall" equal to the dearest type is the miner's stand-in for a missing total, not an average.
    "The declared overall price is 6063.62 per square foot, with residential at 5783.65 per square foot and shop at 6063.62 per square foot.",
  ])("leaves a sentence it does not fully understand: %s", (stored) => {
    expect(explainPrice(stored, unsold(4258))).toBe(stored);
  });
});
