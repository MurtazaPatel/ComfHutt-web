"use client";

import { useRef, useState, type CSSProperties } from "react";
import { EXAMPLE, ExampleFoot, ExampleTag, useExamplePhase } from "./shared";
import styles from "./OptionB.module.css";

const FLOORS = Array.from({ length: EXAMPLE.floors }, (_, index) => EXAMPLE.floors - index);
const UNITS = Array.from({ length: EXAMPLE.flatsPerFloor }, (_, index) => index + 1);
const waits = (block: string, floor: number) => block === "B" && floor >= EXAMPLE.waitsFromFloor;

/** The floor list from the sales desk. Tap the flat you were offered and the record answers for that flat. */
export default function OptionB() {
  const ref = useRef<HTMLDivElement>(null);
  const phase = useExamplePhase(ref, 0.35);
  const [flat, setFlat] = useState<string>(EXAMPLE.offered);
  const [block, number] = flat.split("-");
  const waiting = waits(block, Math.floor(Number(number) / 100));

  return (
    <div className="relative z-10 mx-auto w-full max-w-[1040px] px-4 pb-12 sm:px-6">
      <div ref={ref} data-phase={phase} className={styles.desk}>
        <div className={styles.words}>
          <ExampleTag className="mb-3" />
          <h2 id="which-flat" className="t-h3 text-crux-ink">Which flat did they offer you? Tap it.</h2>
          <div aria-live="polite" className={styles.answer}>
            <p className="text-[17px] font-semibold leading-6 text-crux-ink">
              {waiting ? `${flat} has to wait.` : `${flat} does not have to wait.`}
            </p>
            <p className="mt-1 text-[15px] leading-6 text-crux-text-secondary">
              {waiting
                ? "By the approved plan it may be built only after another plot gets its completion permission."
                : `The wait in the approved plan is for ${EXAMPLE.waitingFlats} other flats, all in Block B.`}
            </p>
            <p className="mt-2 text-[15px] font-medium leading-6 text-crux-green-deep">
              {waiting ? "Ask: “May I see that permission?”" : "Ask: “What work is left on my floor?”"}
            </p>
          </div>
        </div>

        <div role="radiogroup" aria-labelledby="which-flat" className={styles.sheet}>
          {EXAMPLE.blocks.map((name) => (
            <div key={name} className={styles.block}>
              <span aria-hidden className={styles.tank} />
              {FLOORS.map((floor, row) => (
                <div key={floor} className={styles.floor} style={{ "--row": row } as CSSProperties}>
                  {UNITS.map((unit) => {
                    const id = `${name}-${floor}0${unit}`;
                    const wait = waits(name, floor);
                    return (
                      <label key={unit} className={styles.flat} data-waits={wait || undefined}>
                        <input type="radio" name="example-flat" value={id} checked={flat === id} onChange={() => setFlat(id)} className="sr-only" aria-label={`${id}${wait ? ", waits" : ""}`} />
                        <span className={styles.door}>{floor}0{unit}</span>
                      </label>
                    );
                  })}
                </div>
              ))}
              <p className={styles.name}>
                <b>Block {name}</b> {name === "B" && <span>striped flats wait</span>}
              </p>
            </div>
          ))}
        </div>
        <p className={styles.source}>Source: GujRERA filings, as of April 2024</p>
      </div>
      <ExampleFoot className="mt-1 sm:mt-3" />
    </div>
  );
}
