import type { ComponentType } from "react";
import Report1 from "./Report1";
import Report2 from "./Report2";
import Report3 from "./Report3";

const REPORTS: Record<string, ComponentType> = { R1: Report1, R2: Report2, R3: Report3 };

/** Which example stands below the hero. A local-only build setting for choosing between designs; unset, the present card stays. */
export const ExampleReport = REPORTS[process.env.NEXT_PUBLIC_HERO_EXAMPLE ?? ""];
