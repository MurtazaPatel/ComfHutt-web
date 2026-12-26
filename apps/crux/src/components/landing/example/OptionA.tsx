"use client";

import { useRef } from "react";
import { EXAMPLE, ExampleFoot, ExampleTag, useExamplePhase } from "./shared";
import styles from "./OptionA.module.css";

/** The token receipt, filled in and not yet signed. CRUX has put a ring round the flat and written why beside it. */
export default function OptionA() {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useExamplePhase(ref, 0.4);
  return (
    <div className="relative z-10 mx-auto w-full max-w-[1040px] px-4 pb-14 sm:px-6 sm:pb-16">
      <div ref={ref} data-phase={phase} className={styles.desk}>
        <div className={styles.slip}>
          <div className={styles.head}>
            <p className={styles.title}>Token receipt</p>
            <p className={styles.flat}>
              Flat <span className={styles.pen}>{EXAMPLE.offered}</span>
              <svg aria-hidden viewBox="0 0 160 70" preserveAspectRatio="none" className={styles.ring}>
                <path pathLength={1} d="M112 9C74 1 14 8 6 33c-7 23 46 33 88 30 38-3 63-17 60-35C151 10 104 2 62 8" />
              </svg>
            </p>
          </div>
          <p className={styles.line}>
            Received from <span className={styles.pen}>you</span>
          </p>
          <p className={styles.line}>
            Project <span className={styles.pen}>{EXAMPLE.name}</span>
          </p>
          <div className={styles.foot}>
            <p className={styles.amount}>
              <span aria-hidden>₹</span> <span className={styles.pen}><span className="sr-only">₹</span>1,00,000</span>
            </p>
            <p className={styles.sign}>Your signature</p>
          </div>
        </div>

        <div className={styles.note}>
          <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className={styles.lead}>
            <path pathLength={1} d="M0 26C30 4 62 6 100 14" />
          </svg>
          <h2 className="t-h3 text-crux-ink">This flat has to wait.</h2>
          <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">
            The approved plan allows {EXAMPLE.waitingFlats} of the {EXAMPLE.flats} flats only after another plot gets its
            completion permission. {EXAMPLE.offered} is one of them.
          </p>
          <p className="mt-3 text-[15px] font-medium leading-6 text-crux-green-deep">
            Ask: “May I see that permission?”
            <span lang="gu" className="block">“એ પરવાનગી મને બતાવશો?”</span>
          </p>
          <p className="mt-3 text-[13px] leading-5 text-crux-text-secondary">Source: GujRERA filings, as of April 2024</p>
        </div>
      </div>
      <div className="mt-6 flex items-center gap-3 sm:mt-8">
        <ExampleTag />
        <ExampleFoot className="flex-1" />
      </div>
    </div>
  );
}
