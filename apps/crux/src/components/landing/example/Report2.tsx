/** R2, the letter and the question. The grade is as tall as the screen allows; beside it stands only what to ask. */
export default function Report2() {
  return (
    <section aria-labelledby="example-report" className="surface-ink flex min-h-svh flex-col">
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-between px-5 py-8 sm:px-12 sm:py-12">
        <h2 id="example-report" className="text-[15px] leading-6 text-crux-ink-muted">
          Namuna Heights, an invented example
        </h2>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:gap-14">
          <p className="-ml-[0.06em] shrink-0 text-[min(70vw,40svh)] leading-[0.727] font-bold tracking-[-0.07em] lg:text-[min(44vw,74svh)]">
            B+
          </p>
          <div>
            <p className="text-[28px] leading-[1.12] font-semibold tracking-[-0.03em] text-crux-mint lg:text-[44px]">
              “Is my flat one of the 24?”
            </p>
            <p className="mt-4 text-[15px] leading-6 lg:mt-6 lg:text-[17px] lg:leading-7">
              Ask this first. 24 of 64 flats may be built only after another plot gets its completion permission.
            </p>
          </div>
        </div>

        <p className="text-[15px] leading-6 text-crux-ink-muted">
          Strong: price, construction, neighbourhood, paperwork. Open: the builder has no other project on GujRERA, and some
          courts are not searched. Source: GujRERA filings, as of 30 September 2026
        </p>
      </div>
    </section>
  );
}
