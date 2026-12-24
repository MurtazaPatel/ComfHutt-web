/**
 * Switches for the CRUX chat screen. Both default OFF.
 *
 * NEXT_PUBLIC_ values are inlined at build time, so changing one needs a redeploy.
 *
 * - NEXT_PUBLIC_CRUX_CHAT=1        / is the landing page, /ask is the chat, and /p/[id] opens that same chat on
 *                                  one project. Off: the present pages, unchanged, and /ask does not exist.
 * - NEXT_PUBLIC_CRUX_CHAT_TYPED=1  typed questions go to the answering service, and Ask CRUX appears beside
 *                                  selected words. While that service is off or busy, the plain answers
 *                                  stand in. The grade never depends on this switch.
 */
export const ASK_CHAT_ENABLED = process.env.NEXT_PUBLIC_CRUX_CHAT === "1";
export const ASK_TYPED_ENABLED = process.env.NEXT_PUBLIC_CRUX_CHAT_TYPED === "1";

/** The chat's own address. */
export const CHAT_HOME = "/ask";

/** Where every "Grade a project" style link goes. Pass the address used while the chat is off. */
export function gradeHref(whenOff = "/#search"): string {
  return ASK_CHAT_ENABLED ? CHAT_HOME : whenOff;
}

/** Extra questions someone may buy once their free ones for the day are used. */
export interface PackOffer {
  questions: number;
  priceInr: number;
  /** Where the purchase is made. */
  href: string;
  /** Set on the preview page only: an invented price, named as one on screen. */
  sample?: boolean;
}

/** There is no default price. Without all three settings no pack exists and nothing about one is shown. */
export function packOffer(): PackOffer | null {
  const questions = Number(process.env.NEXT_PUBLIC_CRUX_PACK_QUESTIONS);
  const priceInr = Number(process.env.NEXT_PUBLIC_CRUX_PACK_PRICE_INR);
  const href = process.env.NEXT_PUBLIC_CRUX_PACK_PATH ?? "";
  return Number.isInteger(questions) && questions > 0 && Number.isInteger(priceInr) && priceInr > 0 && /^\/[a-z]/.test(href)
    ? { questions, priceInr, href } : null;
}
