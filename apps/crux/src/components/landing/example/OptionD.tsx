"use client";

import { useRef, type CSSProperties } from "react";
import { EXAMPLE, ExampleFoot, ExampleTag, useExamplePhase } from "./shared";
import styles from "./OptionD.module.css";

/** Every second quarterly filing: months after June 2024, and the per cent reported. 50 to 74 in the last year is 2 a month. */
const FILED = [[3, 16], [9, 33], [15, 50], [21, 63], [27, 74]] as const;
/** The remaining 26 at 2 a month take 13 months, to October 2027. */
const READY_MONTH = 40;
const STOREY = 24;
const ROOF = 20;
const at = (month: number, turn = 0) => ({ "--month": month, "--turn": turn }) as CSSProperties;

/** The same block of flats, with only as much of it there as was reported. The top floor is still a bare frame. */
function Block({ done }: { done: number }) {
  const all = (EXAMPLE.floors * STOREY * done) / 100;
  const floors = Math.max(1, Math.floor((EXAMPLE.floors * done) / 100));
  const ground = EXAMPLE.floors * STOREY + ROOF;
  return (
    <svg viewBox={`0 0 80 ${ground}`} preserveAspectRatio="none" className={styles.block}>
      {/* Steel for the floor to come. */}
      {[8, 26, 51, 69].map((x) => <rect key={x} x={x} y={ground - all} width="3" height={all} className="fill-crux-text-muted" />)}
      {Array.from({ length: floors }, (_, floor) => {
        const y = ground - (floor + 1) * STOREY;
        const bare = floor === floors - 1;
        return (
          <g key={floor}>
            {!bare && (
              <>
                <rect x="4" y={y} width="72" height={STOREY} className={styles.wall} />
                <rect x="11" y={y + 7} width="24" height={STOREY - 7} className="fill-crux-green-deep" />
                <rect x="8" y={y + 14} width="30" height="8" className="fill-crux-green" />
                <rect x="50" y={y + 8} width="16" height="10" className="fill-crux-green-deep" />
              </>
            )}
            <rect x="0" y={y} width="80" height="3" className="fill-crux-ink" />
          </g>
        );
      })}
    </svg>
  );
}

/** The one that is not there yet. */
function Planned() {
  const ground = EXAMPLE.floors * STOREY + ROOF;
  return (
    <svg viewBox={`0 0 80 ${ground}`} preserveAspectRatio="none" className={`${styles.block} ${styles.planned}`}>
      <path d={`M4 ${ground}V${ROOF}H76V${ground}M18 ${ROOF}V6H40V${ROOF}`} />
      {Array.from({ length: EXAMPLE.floors - 1 }, (_, floor) => <path key={floor} d={`M4 ${ROOF + (floor + 1) * STOREY}H76`} />)}
    </svg>
  );
}

/** One building as the builder reported it, every six months. Then the same pace carried on, then the filed date. */
export default function OptionD() {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useExamplePhase(ref, 0.28);
  return (
    <div className="relative z-10 w-full">
      <div ref={ref} data-phase={phase} className={styles.scene}>
        <div className={styles.words}>
          <ExampleTag className="mb-3" />
          <h2 className="t-h3 text-crux-ink">Will it be ready in time?</h2>
          <p className="mt-2 text-[15px] leading-6 text-crux-text-secondary">
            At last year’s pace, yes: around October 2027.
          </p>
        </div>
        <div aria-hidden className={styles.years}>
          {FILED.map(([month, done], index) => (
            <div key={month} className={styles.place} data-built style={at(month, index)}>
              <Block done={done} />
            </div>
          ))}
          <div className={styles.place} style={at(FILED[FILED.length - 1][0])}>
            <svg viewBox="0 0 120 200" className={styles.crane}>
              <path d="M88 200V22M84 200V22M84 22l4 0M20 30H112M86 10 24 30M86 10l24 20M86 10v20M34 30v44M30 74h8v6h-8z" />
            </svg>
          </div>
          <div className={styles.place} data-planned style={at(READY_MONTH)}><Planned /></div>
          <span className={styles.spare} />
          <span className={styles.flag} />
        </div>
        <ul className={styles.dates}>
          {FILED.map(([month, done], index) => (
            <li key={month} style={at(month)}>
              <b>{done}%</b>
              {index === 0 && <span>Sept 2024</span>}
              {index === FILED.length - 1 && <span>Sept 2026</span>}
            </li>
          ))}
          <li style={at(READY_MONTH)}><b>Ready</b><span>Oct 2027</span></li>
          <li className={styles.gap}><b>20 months</b><span>to spare</span></li>
          <li className={styles.end}><b>RERA date</b><span>June 2029</span></li>
        </ul>
        <div className={styles.more}>
          <p className="text-[15px] font-medium leading-6 text-crux-green-deep">Ask: “What work is left, and in what order?”</p>
          <p className="mt-1 text-[13px] leading-5 text-crux-text-secondary">
            Our sum, not a promise. Source: GujRERA filings, as of 30 September 2026
          </p>
        </div>
        <ExampleFoot className="mt-2 pb-8" />
      </div>
    </div>
  );
}
