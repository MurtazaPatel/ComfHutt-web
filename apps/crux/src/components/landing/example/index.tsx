import dynamic from "next/dynamic";

/** The designs the founder chose from. Local only: nothing is set on the live site, so the present card shows. */
const DESIGNS = {
  P1: dynamic(() => import("./Pain1")),
  P2: dynamic(() => import("./Pain2")),
  P3: dynamic(() => import("./Pain3")),
  R1: dynamic(() => import("./Report1")),
  R2: dynamic(() => import("./Report2")),
  R3: dynamic(() => import("./Report3")),
};

const choice = process.env.NEXT_PUBLIC_HERO_EXAMPLE as keyof typeof DESIGNS | undefined;

export const PAIN = (choice && DESIGNS[choice]) || null;
/** P1 shares the first screen with the hero. The others are screens of their own below it. */
export const PAIN_WITH_HERO = choice === "P1";
