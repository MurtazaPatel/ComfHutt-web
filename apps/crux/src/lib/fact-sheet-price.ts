/**
 * The fact sheet's stored price is the average over ALL units, sold and unsold. The grade page shows the price of the UNSOLD
 * units only. This replaces the sheet's one price sentence with both numbers, each named, when the project has a grade price.
 *
 * The stored text is machine-written, so its wording varies. A sentence that is not fully understood is left exactly as stored.
 */
import type { PayloadFacts } from "@/lib/fg1/types";

type GradePrice = NonNullable<PayloadFacts["price"]>;

const AMOUNT = String.raw`(?:Rs\.?\s*|₹\s*)?(\d[\d,]*(?:\.\d+)?)`;
const PER = String.raw`per (?:square foot|sq\.? ?ft)`;
/** Optional ", with residential at 5783.65 per square foot and shop at 6063.62 per square foot". */
const TYPES = String.raw`(?:, with (residential) at ${AMOUNT} ${PER} and (shop) at ${AMOUNT} ${PER})?`;

/** The wordings seen on the live sheets. Each captures: overall, then residential and shop with their rates. */
const SENTENCES = [
  new RegExp(String.raw`The (?:declared overall|overall declared) price is ${AMOUNT} ${PER}${TYPES}\.(?=\s|$)`, "i"),
  new RegExp(String.raw`The (?:declared overall|overall declared) price ${PER} is ${AMOUNT}${TYPES}\.(?=\s|$)`, "i"),
  new RegExp(String.raw`Declared prices include ${AMOUNT} ${PER} overall${TYPES}\.(?=\s|$)`, "i"),
];

const toNumber = (raw: string) => Number(raw.replace(/,/g, ""));
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function explainPrice(paragraph: string, price: GradePrice | null): string {
  // Sold-out projects have no unsold price to set beside the average.
  if (!price || price.basis !== "unbooked") return paragraph;

  for (const pattern of SENTENCES) {
    const match = pattern.exec(paragraph);
    if (!match) continue;
    const [sentence, overallRaw, residential, residentialRaw, , shopRaw] = match;
    const overall = toNumber(overallRaw);
    let units = "homes";
    let split = "";
    if (residential) {
      const homes = toNumber(residentialRaw);
      const shops = toNumber(shopRaw);
      // Without a filed total the miner stores the dearest type as "overall": that is not an average, so do not call it one.
      if (overall === Math.max(homes, shops)) return paragraph;
      units = "homes and shops";
      split = ` (homes ${rupees(homes)}, shops ${rupees(shops)})`;
    }
    // Records from contracts 2.1.8 on price the homes alone and say so; older ones mix homes and shops.
    const unsold = price.covers === "homes" ? "homes" : price.covers === "commercial" ? "shops and offices" : units;
    const explained =
      `The average declared price is ${rupees(overall)} per sq ft over all ${units}, sold and unsold${split}. ` +
      `For unsold ${unsold} only, it is ${rupees(price.per_sqft)}.`;
    // A function, so that nothing in the text is read as a replacement pattern.
    return paragraph.replace(sentence, () => explained);
  }
  return paragraph;
}
