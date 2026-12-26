"use client";

import { usePlayed } from "./usePlayed";

/** Kind 2, a screen of its own: how a family buys, the question nobody asks, and the answer. */
export default function Pain2() {
  const { ref, play } = usePlayed<HTMLElement>(0.6);
  return (
    <section ref={ref} data-play={play} aria-labelledby="pain-line" className="pain surface-ink flex min-h-svh flex-col items-center justify-center px-5 py-16 text-center">
      <h2 id="pain-line" className="text-[min(11vw,70px)] font-bold leading-[1.04] tracking-[-0.045em] sm:text-[min(6.6vw,104px)]">
        <span className="block text-crux-ink-muted">Everyone saw <br className="sm:hidden" />the sample flat.</span>{" "}
        <span className="mt-[0.25em] block sm:mt-0">Who read <br className="sm:hidden" />the RERA record?</span>{" "}
        <span className="pain-late mt-[0.5em] block text-crux-mint">CRUX did.</span>
      </h2>
      <p className="pain-late mt-6 text-[17px] text-crux-ink-muted sm:text-[22px]">
        Namuna Heights, an example: grade B+
      </p>
    </section>
  );
}
