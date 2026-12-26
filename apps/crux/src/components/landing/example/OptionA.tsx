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
        <div className={styles.book}>
          <div className={styles.slip}>
            <div className={styles.head}>
              <div className={styles.name}>
                <p className={styles.title}>Token receipt</p>
                <ExampleTag />
              </div>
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
              <p className={styles.sign}>
                Not signed yet
                <svg aria-hidden viewBox="0 0 150 20" className={styles.biro}>
                  <path d="M0 10 17 5v10z" className="fill-crux-text-muted" />
                  <path d="M16 4h22v12H16z" className="fill-crux-green-mid" />
                  <path d="M38 3h104a7 7 0 0 1 0 14H38z" className="fill-crux-ink" />
                  <path d="M96 1h44v3H96z" className="fill-crux-green" />
                </svg>
              </p>
            </div>
          </div>
        </div>

        <div className={styles.note}>
          <svg aria-hidden viewBox="0 0 100 40" preserveAspectRatio="none" className={styles.lead}>
            <path pathLength={1} d="M0 30C24 2 62 2 100 14" />
          </svg>
          <h2 className="t-h3 text-crux-ink">This flat has to wait.</h2>
          <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">
            By the approved plan, {EXAMPLE.waitingFlats} of the {EXAMPLE.flats} flats may be built only after another plot
            gets its completion permission.
          </p>
          <p className="mt-3 text-[15px] font-medium leading-6 text-crux-green-deep">
            Ask: “May I see that permission?”
            <span lang="gu" className="block">“એ પરવાનગી મને બતાવશો?”</span>
          </p>
          <p className="mt-3 text-[13px] leading-5 text-crux-text-secondary">Source: GujRERA filings, as of April 2024</p>
        </div>
      </div>
      <ExampleFoot className="mt-4 sm:mt-8" />
    </div>
  );
}
