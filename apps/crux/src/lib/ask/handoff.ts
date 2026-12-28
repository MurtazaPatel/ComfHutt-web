import type { PublicIndexRow } from "@/lib/fg1/types";
import type { Quote } from "./quote";

/**
 * What the landing box passes to the chat.
 *
 * It is held in memory for the one page change and nowhere else, so what someone typed never appears in
 * an address, in browser storage or in page analytics.
 */
export interface Handoff {
  text?: string;
  row?: PublicIndexRow;
  /** Words selected on another page, to sit beside the question. */
  quote?: Quote;
  /** They want to check a message, so the box for it is open when they arrive. */
  claim?: boolean;
  /** Where the box stood on the landing page, so it can glide on from there. */
  top?: number;
}

const FRESH_MS = 10_000;
let waiting: { handoff: Handoff; at: number } | null = null;

export function handOff(handoff: Handoff): void {
  waiting = { handoff, at: Date.now() };
}

/** Read once. An old one, from a page change that never finished, is dropped. */
export function takeHandoff(): Handoff | null {
  const taken = waiting;
  waiting = null;
  return taken && Date.now() - taken.at < FRESH_MS ? taken.handoff : null;
}
