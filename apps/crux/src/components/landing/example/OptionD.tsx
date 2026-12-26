"use client";

import { useRef, type CSSProperties } from "react";
import { EXAMPLE, ExampleFoot, ExampleTag, useExamplePhase } from "./shared";
import styles from "./OptionD.module.css";

/** Per cent done in each quarterly filing, June 2024 to September 2026. 50 to 74 in the last year is 2 a month. */
const FILED = [8, 16, 24, 33, 42, 50, 57, 63, 69, 74];
/** The same 2 a month, carried on until nothing is left: months after June 2024, and per cent. */
const AHEAD = [[30, 80], [33, 86], [36, 92], [40, 100]] as const;
const RERA_MONTH = 60;
const at = (month: number, done: number, turn: number) => ({ "--month": month, "--done": done / 100, "--turn": turn }) as CSSProperties;

/** The same building every three months, as the builder reported it. Then dotted at the same pace, then the date. */
export default function OptionD() {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useExamplePhase(ref, 0.35);
  return (
    <div className="relative z-10 w-full">
      <div ref={ref} data-phase={phase} className={styles.scene}>
        <div className={styles.words}>
          <ExampleTag className="mb-3" />
          <h2 className="t-h3 text-crux-ink">Will it be ready in time?</h2>
          <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">
            At last year’s pace, around October 2027. The RERA date is 30 June 2029.
          </p>
        </div>
        <div aria-hidden className={styles.years}>
          {FILED.map((done, index) => (
            <span key={index} className={styles.built} data-last={index === FILED.length - 1 || undefined} style={at(index * 3, done, index)} />
          ))}
          {AHEAD.map(([month, done], index) => (
            <span key={month} className={styles.ahead} data-whole={done === 100 || undefined} style={at(month, done, FILED.length + index)} />
          ))}
          <span className={styles.spare} style={at(RERA_MONTH, 100, 0)}><b>20 months to spare</b></span>
          <span className={styles.flag} style={at(RERA_MONTH, 100, 0)} />
        </div>
        <div className={styles.dates}>
          <p style={at(0, 0, 0)}>June 2024</p>
          <p style={at(27, 0, 0)}><b>74% built</b><br />Sept 2026</p>
          <p style={at(40, 0, 0)}>Oct 2027</p>
          <p style={at(60, 0, 0)}><b>RERA date</b><br />June 2029</p>
        </div>
        <div className={styles.more}>
          <p className="text-[15px] font-medium leading-6 text-crux-green-deep">Ask: “What work is left, and in what order?”</p>
          <p className="mt-1 text-[13px] leading-5 text-crux-text-secondary">
            Worked out from the builder’s own filings, not a promise. Source: GujRERA filings, as of 30 September 2026
          </p>
        </div>
        <ExampleFoot className="mt-2 pb-8" />
      </div>
      <span className="sr-only">{EXAMPLE.name}: 20 months to spare between the two dates.</span>
    </div>
  );
}
