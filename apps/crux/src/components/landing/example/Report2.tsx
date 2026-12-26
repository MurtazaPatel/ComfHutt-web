/** R2, the letter and the question. The grade is as tall as the screen allows; beside it stands only what to ask. */
export default function Report2() {
  return (
    <section aria-labelledby="example-report" className="surface-ink flex min-h-svh flex-col text-[15px] leading-6 lg:text-[18px] lg:leading-7">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between gap-5 px-5 py-7 sm:px-12 sm:py-12">
        <h2 id="example-report" className="text-crux-ink-muted">
          Namuna Heights, an invented example
        </h2>

        {/* On a wide screen the words begin at the top of the letter and end on its foot. */}
        <div className="flex flex-col gap-5 lg:flex-row lg:gap-16">
          <p className="-ml-[0.06em] shrink-0 text-[min(70vw,36svh)] leading-[0.727] font-bold tracking-[-0.07em] lg:text-[min(44vw,74svh)]">
            B+
          </p>
          <div className="flex flex-col justify-between gap-5">
            <p className="max-w-[34ch] lg:-mt-1.5">A sound record. Strong on price, construction, neighbourhood and paperwork.</p>
            <div>
              <p className="text-[min(30px,7.6vw)] leading-[1.05] font-semibold tracking-[-0.035em] text-crux-mint lg:text-[min(4.6vw,64px)]">
                “Is my flat <br className="hidden lg:inline" />one of the 24?”
              </p>
              <p className="mt-3 max-w-[40ch] lg:mt-6 lg:-mb-1.5">
                Ask this first. 24 of 64 flats may be built only after another plot gets its completion permission.
              </p>
            </div>
          </div>
        </div>

        <p className="text-crux-ink-muted">
          Still open: the builder has no other GujRERA project; some courts are not searched.{" "}
          <span className="block">Source: GujRERA filings, <span className="whitespace-nowrap">as of 30 September 2026</span></span>
        </p>
      </div>
    </section>
  );
}
