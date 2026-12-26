/**
 * R1, the note. The whole report is one paragraph and the grade is its first letter.
 * --s and --l are the text's size and line; the letter is cut to stand exactly three lines tall.
 */
export default function Report1() {
  return (
    <section
      aria-labelledby="example-report"
      className="flex min-h-svh items-center bg-background py-10 text-crux-text-primary [--l:31px] [--s:21px] sm:[--l:calc(var(--s)*1.42)] sm:[--s:clamp(30px,2.75vw,42px)]"
    >
      <div className="mx-auto w-full max-w-[calc(var(--s)*24+80px)] px-5 sm:px-10">
        <h2 id="example-report" className="text-[15px] leading-6 text-crux-text-secondary">
          Namuna Heights, an invented example
        </h2>

        <div className="mt-6 text-[length:var(--s)] leading-(--l) font-medium tracking-[-0.022em] sm:mt-9">
          <p>
            <strong className="float-left mr-[0.09em] -ml-[0.06em] text-[length:calc((2*var(--l)+0.727*var(--s))/0.727)] leading-[calc(3*var(--l))] font-bold tracking-[-0.06em] text-crux-ink">
              B+
            </strong>{" "}
            A sound record. Strong on price, construction, neighbourhood and paperwork.{" "}
            <span className="text-crux-text-secondary">
              Still open: the builder has no other GujRERA project; some courts are not searched.
            </span>
          </p>
          <p className="clear-both mt-[calc(var(--l)*0.6)]">
            Look here first. 24 of 64 flats may be built only after another plot gets its completion permission.{" "}
            <span className="block text-crux-green-dark">Ask: “Is mine one of them?”</span>
          </p>
        </div>

        <p className="mt-7 text-[15px] leading-6 text-crux-text-secondary sm:mt-10">
          Source: GujRERA filings, <span className="whitespace-nowrap">as of 30 September 2026</span>
        </p>
      </div>
    </section>
  );
}
