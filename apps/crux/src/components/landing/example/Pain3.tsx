"use client";

import { usePlayed } from "./usePlayed";

const LINE = "text-[min(12.6vw,64px)] font-bold leading-[1.02] tracking-[-0.045em] landscape:text-[min(6.1vw,100px)]";
const HALF = "flex flex-1 flex-col justify-center px-5 py-10 landscape:px-[max(20px,5vw)]";

/** Kind 2, a screen of its own: the same words before and after the money. The seam is the token. */
export default function Pain3() {
  const { ref, play } = usePlayed<HTMLElement>(0.6);
  return (
    <section ref={ref} data-play={play} aria-label="Before and after the token" className="pain flex min-h-svh flex-col overflow-hidden bg-white landscape:flex-row">
      <div className={HALF}>
        <p className="text-[18px] text-crux-text-secondary md:text-[22px]">Before the token</p>
        <h2 className={`mt-4 text-crux-ink ${LINE}`}>Can our flat <br />be built yet?</h2>
        <p className="mt-6 text-[18px] leading-normal md:mt-7 md:text-[22px] max-md:landscape:text-[15px] text-crux-green-dark">
          CRUX finds 24 of 64 flats that can’t. <br />
          Namuna Heights, an example.
        </p>
      </div>
      <div className={`pain-after surface-ink ${HALF}`}>
        <p className="text-[18px] text-crux-ink-muted md:text-[22px]">After the token</p>
        <p className={`mt-4 ${LINE}`}>Our flat can’t <br />be built yet.</p>
        {/* Nothing to say here any more: the space keeps the two sentences level. */}
        <div aria-hidden className="mt-7 hidden h-[45px] md:h-[66px] landscape:block" />
      </div>
    </section>
  );
}
