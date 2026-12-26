"use client";

import { useState, type MouseEvent } from "react";

/** Made-up findings for a made-up project. A check to ask about is one that carries a `reason` in a real grade. */
const GROUPS = [
  {
    label: "Good in the records",
    look: "font-bold text-crux-ink",
    checks: [
      { name: "Price", question: "Is the price fair for this area?", found: "The price the builder gave RERA is in the fair range for projects nearby." },
      { name: "Construction", question: "How much is built so far?", found: "The builder told RERA 74% by 30 September 2026. The RERA date to finish is 30 June 2029." },
      { name: "Neighbourhood", question: "Are daily needs close by?", found: "Yes, going by the map. We do not visit the site." },
      { name: "Paperwork", question: "Are the main papers there?", found: "Yes. The main papers are with RERA, and the builder’s last update came on time." },
    ],
  },
  {
    label: "Ask about these",
    look: "text-crux-text-secondary",
    checks: [
      { name: "Land", question: "Can every flat be built now?", found: "Not yet. 24 of the 64 flats must wait. Another plot has to get its permission first.", ask: "Is my flat one of them?" },
      { name: "Builder", question: "Have they finished homes before?", found: "We can’t tell. RERA shows no other project under this firm’s name.", ask: "Which projects have you finished before?" },
      { name: "Courts", question: "Are there any court cases?", found: "No confirmed case so far. But a case in a court we have not searched would not show here.", ask: "Can I have a written list of any cases?" },
    ],
  },
];
const CHECKS: { name: string; question: string; found: string; ask?: string }[] = GROUPS.flatMap((group) => group.checks);

/** The hero's box takes the cursor. Without scripts the link still leads up to it. */
function toBox(event: MouseEvent) {
  const box = document.querySelector<HTMLTextAreaElement>("#search textarea");
  if (!box) return;
  event.preventDefault();
  // Focus inside the touch itself, or a phone will not open its keyboard.
  box.focus({ preventScroll: true });
  document.getElementById("hero")?.scrollIntoView();
}

/** An example of a grade. The type is the chart: bold names are good in the records, light ones are worth a question. */
export default function ExampleReport() {
  const [picked, setPicked] = useState("Land");
  return (
    <section aria-labelledby="example-report" className="flex min-h-svh items-center bg-white py-12 text-crux-text-primary sm:py-6">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-10">
        <h2 id="example-report" className="text-[26px] font-semibold leading-tight tracking-[-0.025em] text-crux-ink sm:text-[34px]">This is what you get from CRUX.</h2>
        <p className="mt-2 text-[17px] leading-6 text-crux-text-secondary sm:text-[20px] sm:leading-7">One grade, seven checks, and what to ask the builder.</p>

        <div className="mt-8 flex items-end gap-5 sm:mt-7 sm:gap-8">
          <p className="-ml-[0.06em] text-[112px] font-bold leading-[0.727] tracking-[-0.07em] text-crux-ink sm:text-[180px]">B+</p>
          <div className="-mb-1 text-[17px] leading-6 sm:text-[20px] sm:leading-7">
            <p className="text-[15px] text-crux-text-secondary">Namuna Heights, <span className="whitespace-nowrap">a made-up example</span></p>
            <p className="mt-1">A good record, <br className="hidden sm:inline" />with a few things to ask about.</p>
          </div>
        </div>

        <div className="mt-8 space-y-4 sm:mt-7 sm:space-y-3.5">
          {GROUPS.map(({ label, look, checks }) => (
            <div key={label}>
              <p id={`checks-${label[0]}`} className="text-[15px] leading-6 text-crux-text-secondary">{label}</p>
              <ul aria-labelledby={`checks-${label[0]}`} className={`flex flex-wrap gap-x-[0.34em] text-[30px] leading-[46px] tracking-[-0.035em] sm:text-[clamp(24px,4vw,46px)] sm:leading-[max(44px,1.3em)] ${look}`}>
                {checks.map(({ name }) => (
                  <li key={name}>
                    <button
                      type="button"
                      aria-pressed={picked === name}
                      aria-controls="example-found"
                      onClick={() => setPicked(name)}
                      className={`cursor-pointer touch-manipulation underline underline-offset-[0.2em] transition-colors duration-200 motion-reduce:transition-none ${picked === name ? "decoration-crux-green decoration-4" : "decoration-crux-text-muted/45 decoration-2 hover:decoration-crux-green-bright"}`}
                    >
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[15px] sm:mt-2 leading-6 text-crux-text-secondary">Touch any word to see what we found.</p>

        {/* Every answer holds its place, so touching a name moves nothing. */}
        <div id="example-found" aria-live="polite" className="mt-5 grid max-w-[72ch] text-[17px] leading-6 sm:text-[20px] sm:leading-7">
          {CHECKS.map(({ name, question, found, ask }) => (
            <div key={name} className={`col-start-1 row-start-1 transition-opacity duration-200 motion-reduce:transition-none ${picked === name ? "" : "invisible opacity-0"}`}>
              <p className="font-semibold">{question}</p>
              <p>{found}</p>
              {ask && <p className="font-semibold text-crux-green-dark">Ask the builder: “{ask}”</p>}
            </div>
          ))}
        </div>

        <div className="mt-6 text-[15px] leading-6 text-crux-text-secondary xl:flex xl:items-center xl:gap-6">
          <p>Some courts are not searched yet. <span className="whitespace-nowrap">This is not a valuation.</span></p>
          <p>Source: GujRERA filings, <span className="whitespace-nowrap">as of 30 September 2026</span></p>
          <a href="#search" onClick={toBox} className="inline-flex min-h-11 items-center font-semibold text-crux-green-dark underline underline-offset-4">Check your project</a>
        </div>
      </div>
    </section>
  );
}
