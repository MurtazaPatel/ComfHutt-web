import dynamic from "next/dynamic";

/**
 * Three ways to show the pain point on the home page, for the founder to choose from
 * (docs/next/example-2/PAIN.md). Local only: nothing is set on the live site, so the present card shows.
 */
const PAINS = {
  P1: dynamic(() => import("./Pain1")),
  P2: dynamic(() => import("./Pain2")),
  P3: dynamic(() => import("./Pain3")),
};

const choice = process.env.NEXT_PUBLIC_HERO_EXAMPLE;

export const PAIN = choice === "P1" || choice === "P2" || choice === "P3" ? PAINS[choice] : null;
/** P1 shares the first screen with the hero. P2 and P3 are screens of their own below it. */
export const PAIN_WITH_HERO = choice === "P1";
