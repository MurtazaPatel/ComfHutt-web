"use client";

import { usePlayedOnce } from "@/hooks/usePlayedOnce";

const HALF = "flex flex-1 flex-col justify-center px-5 py-8 landscape:px-[max(20px,4.6vw)]";
const LEAD = "text-[min(5.6vw,34px)] font-semibold leading-tight tracking-[-0.025em] landscape:text-[min(2.45vw,38px)]";
const BIG = "mt-4 text-[min(12.4vw,72px)] font-bold leading-[1.02] tracking-[-0.045em] landscape:mt-[1.6vw] landscape:text-[min(6vw,96px)]";
/** Side by side, both paragraphs keep the same height, so the two halves stand level. */
const SMALL = "mt-5 max-w-[42ch] text-pretty text-[17px] leading-normal md:text-[20px] landscape:mt-[2.2vw] landscape:min-h-[130px]";

/** The pain CRUX solves: the same fact before and after the money. The seam between the halves is the payment. */
export default function BeforeAfterToken() {
  const { ref, play } = usePlayedOnce<HTMLElement>(0.35);
  return (
    <section ref={ref} data-play={play} aria-labelledby="before-token" className="flex min-h-svh flex-col overflow-hidden bg-white landscape:flex-row">
      <div className={HALF}>
        <h2 id="before-token" className={`text-crux-green-dark ${LEAD}`}>Find the problem before you pay.</h2>
        <p className={`text-crux-ink ${BIG}`}>Can our flat <br />be built yet?</p>
        <p className={`text-crux-text-secondary ${SMALL}`}>
          CRUX reads the public records for you and tells you in simple words. In this made-up example, 24 of the 64 flats must wait for another permission.
        </p>
      </div>
      <div className={`token-after surface-ink ${HALF}`}>
        <p className={`text-crux-mint ${LEAD}`}>Not after you pay.</p>
        <p className={BIG}>Our flat can’t <br />be built yet.</p>
        <p className={`text-crux-ink-muted ${SMALL}`}>
          The paper was always public, but hard to find and read. Now the token is already paid.
        </p>
      </div>
    </section>
  );
}
