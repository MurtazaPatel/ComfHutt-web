"use client";

import { useState } from "react";

/** Invented findings for an invented project. Open means the check carries a reservation, as `reason` does in a real grade. */
const CHECKS = [
  { name: "Price", open: false, why: "The declared price is within the fair range of nearby projects." },
  { name: "Construction", open: false, why: "74% built on 30 September 2026. The RERA date is 30 June 2029.", ask: "What work is left, and in what order?" },
  { name: "Neighbourhood", open: false, why: "Daily needs are close by, going by map data." },
  { name: "Paperwork", open: false, why: "The key papers are on record and the latest filing was on time." },
  { name: "Land", open: true, why: "24 of 64 flats may be built only after another plot gets its completion permission.", ask: "Is my flat one of them?" },
  { name: "Builder", open: true, why: "This is the only project of this firm on GujRERA, so there is no record to judge.", ask: "Which projects have the partners completed before?" },
  { name: "Courts", open: true, why: "No confirmed cases so far, but some courts are not searched. A case there would not show here.", ask: "May I have a written list of any pending cases?" },
];
const FIRST = 4;

/** R3, bold and light. The type is the chart: a bold name is a strong record, a light one still has something open. */
export default function Report3() {
  const [picked, setPicked] = useState(FIRST);
  return (
    <section aria-labelledby="example-report" className="flex min-h-svh items-center bg-white py-8 text-crux-text-primary">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-10">
        <h2 id="example-report" className="text-[15px] leading-6 text-crux-text-secondary">
          Namuna Heights, an invented example
        </h2>
        <div className="mt-5 flex items-end gap-5 sm:mt-8 sm:gap-8">
          <p className="-ml-[0.06em] text-[112px] leading-[0.727] font-bold tracking-[-0.07em] text-crux-ink sm:text-[232px]">B+</p>
          <p className="-mb-1 max-w-[15ch] text-[17px] leading-6 sm:-mb-1.5 sm:max-w-none sm:text-[21px] sm:leading-8">A sound record. <br className="hidden sm:inline" /><strong className="font-bold">Bold</strong> is strong, light is still open.</p>
        </div>

        {/* Strong names stand on the first line, open ones on the second: the place says what the weight says. */}
        <div className="mt-7 text-[30px] leading-[46px] tracking-[-0.035em] sm:mt-12 sm:text-[clamp(22px,3.6vw,48px)] sm:leading-[max(44px,1.36em)]">
          {[false, true].map((group) => (
            <ul key={String(group)} aria-label={group ? "Still open" : "Strong"} className={`flex flex-wrap gap-x-[0.34em] ${group ? "text-crux-text-secondary" : "font-bold"}`}>
              {CHECKS.map(({ name, open }, i) => open === group && (
                <li key={name}>
                  <button
                    type="button"
                    aria-pressed={picked === i}
                    aria-controls="example-why"
                    onClick={() => setPicked(i)}
                    className={`cursor-pointer touch-manipulation underline decoration-2 underline-offset-[0.2em] transition-colors duration-200 motion-reduce:transition-none ${picked === i ? "decoration-crux-green" : "decoration-crux-border hover:decoration-crux-green-bright"}`}
                  >
                    {name}
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </div>

        {/* Every reason holds its place, so touching a name moves nothing. */}
        <div id="example-why" aria-live="polite" className="mt-5 grid max-w-[52ch] text-[17px] leading-6 sm:mt-8 sm:text-[21px] sm:leading-8">
          {CHECKS.map(({ name, why, ask }, i) => (
            <p key={name} className={`col-start-1 row-start-1 transition-opacity duration-200 motion-reduce:transition-none ${picked === i ? "" : "invisible opacity-0"}`}>
              {why} {ask && <span className="block font-semibold text-crux-green-dark">Ask: “{ask}”</span>}
            </p>
          ))}
        </div>

        <p className="mt-6 text-[15px] leading-6 text-crux-text-secondary sm:mt-10">
          Some courts are not searched. <span className="block sm:inline">Source: GujRERA filings, <span className="whitespace-nowrap">as of 30 September 2026</span></span>
        </p>
      </div>
    </section>
  );
}
