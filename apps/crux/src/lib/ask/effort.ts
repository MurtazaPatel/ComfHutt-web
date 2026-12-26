import { visitChoice } from "./choice";

/** How long CRUX may think. It changes how deep an answer goes, never which facts it may use. */
export type Effort = "instant" | "medium" | "high";

export const EFFORTS: readonly Effort[] = ["instant", "medium", "high"];

export const effortChoice = visitChoice<Effort>("crux-effort", EFFORTS);

/** The nearest level that is on, the lower one first, exactly as the server chooses (comfhutt-backend src/modules/admin/controls.ts). Null: none is on. */
export function effortFor(wanted: Effort, on: Record<Effort, boolean> | null): Effort | null {
  if (!on) return wanted;
  const at = EFFORTS.indexOf(wanted);
  return [...EFFORTS.slice(0, at + 1).reverse(), ...EFFORTS.slice(at + 1)].find((effort) => on[effort]) ?? null;
}
