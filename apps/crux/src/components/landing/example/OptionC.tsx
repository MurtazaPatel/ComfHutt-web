"use client";

import { useRef } from "react";
import { EXAMPLE, ExampleFoot, ExampleTag, useExamplePhase } from "./shared";
import styles from "./OptionC.module.css";

/** The star that stands behind every date on a hoarding. */
function Star({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path d="M12 2.5v19M3.8 7.25l16.4 9.5M20.2 7.25 3.8 16.75" />
    </svg>
  );
}

/** The hoarding at the site. Its date has a little star, and what CRUX read stands behind that star. */
export default function OptionC() {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useExamplePhase(ref, 0.4);
  return (
    <div ref={ref} data-phase={phase} className={styles.street}>
      <div className={styles.hoarding}>
        <div aria-hidden className={styles.lamps}>
          {[0, 1, 2, 3].map((lamp) => <span key={lamp} className={styles.lamp} />)}
        </div>
        <div className={styles.board}>
          <div className={styles.small}>
            <p>{EXAMPLE.name}</p>
            <ExampleTag className="bg-crux-ink-text! text-crux-ink!" />
          </div>
          <p className={styles.promise}>
            Possession <span className="whitespace-nowrap">December 2027<Star className={styles.star} /><span className="sr-only">*</span></span>
          </p>
          <p className={styles.print}>*Conditions apply</p>
        </div>
        <div className={styles.under}>
          <Star className={styles.landed} />
          <div className={styles.truth}>
            <h2 className="t-h3 text-crux-ink">The date filed with RERA is 30 June 2029.</h2>
            <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">That is 18 months later than the hoarding says.</p>
            <p className="mt-2 text-[15px] font-medium leading-6 text-crux-green-deep">Ask: “Which date will my agreement carry?”</p>
            <p className="mt-2 text-[13px] leading-5 text-crux-text-secondary">Source: GujRERA filings, as of 30 September 2026</p>
          </div>
        </div>
      </div>
      <div className={styles.ground}>
        <ExampleFoot className="mx-auto max-w-[868px] px-4 py-2 sm:px-6" />
      </div>
    </div>
  );
}
