import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/**
 * Options for the example under the hero (docs/next/hero-example). Chosen when the site is built, with
 * NEXT_PUBLIC_HERO_EXAMPLE=A, B, C or D. Not set, or anything else: null, and the present card stays.
 * Each option is its own chunk, so a page that uses none of them loads none of them.
 */
const OPTIONS: Record<string, ComponentType> = {
  A: dynamic(() => import("./OptionA")),
  B: dynamic(() => import("./OptionB")),
  C: dynamic(() => import("./OptionC")),
  D: dynamic(() => import("./OptionD")),
};

export const HeroExample: ComponentType | null = OPTIONS[process.env.NEXT_PUBLIC_HERO_EXAMPLE ?? ""] ?? null;
