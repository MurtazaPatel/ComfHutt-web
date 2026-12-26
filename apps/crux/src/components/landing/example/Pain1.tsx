"use client";

import { usePlayed } from "./usePlayed";

/** Kind 1, with the hero: the date on file, and the question every buyer can answer from memory. */
export default function Pain1() {
  const { ref, play } = usePlayed<HTMLElement>(0.6);
  return (
    <section ref={ref} data-play={play} aria-label="An example of what CRUX reads" className="pain surface-ink flex min-h-svh items-center">
      <div className="crux-container flex flex-col items-center py-16 text-center sm:py-0">
        <p className="text-balance text-[min(9.6vw,44px)] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[26px] lg:text-[min(2.35vw,34px)]">
          The RERA completion date is 30 June 2029.{" "}
          <span className="pain-late mt-[0.5em] block text-crux-mint sm:mt-0 lg:inline">Is it the date you were told?</span>
        </p>
        <p className="mt-8 text-[15px] text-crux-ink-muted sm:mt-2">CRUX reads it in the filings. <br className="sm:hidden" />Namuna Heights is an example.</p>
      </div>
    </section>
  );
}
