import { visitChoice } from "./choice";

/** How long CRUX may think. It changes how deep an answer goes, never which facts it may use. */
export type Effort = "instant" | "medium" | "high";

export const EFFORTS: readonly Effort[] = ["instant", "medium", "high"];

export const effortChoice = visitChoice<Effort>("crux-effort", EFFORTS);
