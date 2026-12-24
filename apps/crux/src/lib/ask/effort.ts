import { visitChoice } from "./choice";

/** How long CRUX may think. It changes how deep an answer goes, never which facts it may use. */
export type Effort = "instant" | "medium" | "high";

export const EFFORTS: { effort: Effort; label: string; about: string }[] = [
  { effort: "instant", label: "Instant", about: "Quick facts" },
  { effort: "medium", label: "Medium", about: "Balanced" },
  { effort: "high", label: "High", about: "Looks deeper, takes longer" },
];

export const effortChoice = visitChoice<Effort>("crux-effort", EFFORTS.map((item) => item.effort));
