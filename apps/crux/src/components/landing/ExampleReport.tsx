import ToBoxLink from "./ToBoxLink";

type Room = { name: string; question: string; found: string; ask?: string; place: string; door?: "above" | "below"; opening?: boolean };

/**
 * Made-up findings for a made-up project, in reading order. A check to ask about is one that carries a `reason` in a real grade.
 * `place` is the room's width: first on a phone, then on a computer, where four rooms stand over three.
 */
const ROOMS: Room[] = [
  { name: "Price", question: "Is it fair for this area?", found: "In the fair range for projects nearby.", place: "@min-[19.5rem]:col-span-5 @4xl:col-span-5" },
  { name: "Construction", question: "How much is built?", found: "74% built, the builder told RERA.", place: "@min-[19.5rem]:col-span-7 @4xl:col-span-6", door: "below", opening: true },
  { name: "Neighbourhood", question: "Are daily needs close by?", found: "Daily needs are close by, going by the map.", place: "@min-[19.5rem]:col-span-7 @4xl:col-span-7" },
  { name: "Paperwork", question: "Are the main papers there?", found: "The main papers are with RERA.", place: "@min-[19.5rem]:col-span-5 @4xl:col-span-6", opening: true },
  { name: "Land", question: "Can every flat be built now?", found: "24 of the 64 flats can’t be built yet. Another plot of land must get its permission first.", ask: "Is my flat one of them?", place: "@min-[19.5rem]:col-span-12 @4xl:col-span-8", door: "above" },
  { name: "Builder", question: "Have they finished homes before?", found: "RERA shows no other project in this firm’s name.", ask: "Which projects have you finished?", place: "@min-[19.5rem]:col-span-6 @4xl:col-span-8", door: "above" },
  { name: "Courts", question: "Are there any court cases?", found: "No confirmed case in the courts we have searched so far.", ask: "Can you list any cases in writing?", place: "@min-[19.5rem]:col-span-6 @4xl:col-span-8", door: "above" },
];

/** A solid grey over white: plain in daylight, and still dark enough under the text. */
const GREY = "isolate before:absolute before:inset-0 before:-z-10 before:bg-crux-text-secondary/25";

/**
 * A door as a house plan draws it: a gap in the wall, the door, and the curve it swings through.
 * Walls and room edges are in pixels like the door, so the drawing stays joined when the text is made larger.
 * It takes its own space beside the name or under the text, so words can never run into it.
 */
function Door({ side }: { side: "above" | "below" }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 30 36"
      fill="none"
      className={`hidden h-[36px] w-[30px] shrink-0 @min-[19.5rem]:block @4xl:h-[48px] @4xl:w-[40px] ${side === "above" ? "float-right -mt-[16px] ml-2 @4xl:-mt-[28px]" : "-mb-[16px] ml-auto mt-auto -scale-y-100 @4xl:hidden"}`}
    >
      <rect width="30" height="6" className="fill-white" />
      <path d="M29 6v28" className="stroke-crux-ink" strokeWidth="2" />
      <path d="M1 6a28 28 0 0 0 28 28" className="stroke-crux-ink" strokeWidth="1" />
    </svg>
  );
}

/** Windows, drawn inside the thickness of the outer wall. */
const WINDOWS = [
  "left-[12%] w-[16%] -top-[4px] h-[2px]", "left-[60%] w-[22%] -top-[4px] h-[2px]", "left-[14%] w-[20%] -bottom-[4px] h-[2px]", "left-[66%] w-[18%] -bottom-[4px] h-[2px]",
  "top-[28%] h-[10%] -left-[4px] w-[2px]", "top-[56%] h-[12%] -right-[4px] w-[2px]",
];

/** An example of a grade, drawn as the plan of a flat: seven rooms, one check in each. Grey rooms are the ones to ask about. */
export default function ExampleReport() {
  return (
    <section id="features" aria-labelledby="example-report" className="flex min-h-svh items-center bg-white py-6 text-crux-text-primary">
      <div className="@container mx-auto w-full max-w-[1200px] px-5 sm:px-10">
        <div className="@4xl:flex @4xl:items-end @4xl:justify-between @4xl:gap-10">
          <h2 id="example-report" className="text-[1.6875rem] font-bold leading-[1.08] tracking-[-0.035em] text-crux-ink @4xl:max-w-[17ch] @4xl:text-[2.75rem]">Seven things the sample flat can’t show you.</h2>
          <div className="mt-3 flex flex-wrap items-center gap-4 @min-[16rem]:flex-nowrap @4xl:mt-0 @4xl:gap-6">
            <p className="text-[3.75rem] font-bold leading-[0.8] tracking-[-0.07em] text-crux-ink @4xl:text-[7rem]">B+</p>
            <div className="min-w-0 text-[0.875rem] leading-[1.35] @4xl:text-[1.0625rem] @4xl:leading-normal">
              <p className="text-crux-text-secondary">Namuna Heights, <span className="@min-[19.5rem]:whitespace-nowrap">a made-up example</span></p>
              <p className="font-semibold">A good record, with a few things to ask about.</p>
              <p className="text-crux-text-secondary">CRUX grades go from A+ to D.</p>
            </div>
          </div>
        </div>

        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] font-semibold leading-5 @4xl:mt-6 @4xl:text-[1.0625rem] @4xl:leading-6">
          <span className="inline-flex items-center gap-2"><span aria-hidden className="size-3.5 shrink-0 border-2 border-crux-ink bg-white" />White: good records</span>
          <span className="inline-flex items-center gap-2"><span aria-hidden className={`relative size-3.5 shrink-0 border-2 border-crux-ink bg-white ${GREY}`} />Grey: ask the builder</span>
        </p>

        <div className="relative mt-2 border-[6px] border-crux-ink @4xl:mt-3">
          {WINDOWS.map((at) => <span key={at} aria-hidden className={`absolute bg-white ${at}`} />)}
          <ol role="list" className="grid gap-[6px] bg-crux-ink @min-[19.5rem]:grid-cols-12 @4xl:min-h-[min(56svh,36rem)] @4xl:grid-cols-24">
            {ROOMS.map(({ name, question, found, ask, place, door, opening }, i) => (
              <li key={name} className={`relative min-w-0 bg-white p-[10px] wrap-break-word @4xl:px-[24px] @4xl:py-[20px] ${door === "below" ? "flex flex-col" : ""} ${ask ? GREY : ""} ${place}`}>
                {opening && <span aria-hidden className="absolute -left-[6px] bottom-[12px] hidden h-[28px] w-[6px] bg-white @min-[19.5rem]:block @4xl:bottom-[20px] @4xl:h-[40px]" />}
                {door === "above" && <Door side="above" />}
                <h3 className="flex flex-wrap items-baseline gap-x-1 text-[min(1.0625rem,10cqi)] font-bold leading-6 tracking-[-0.025em] text-crux-ink @4xl:gap-x-2.5 @4xl:text-[1.75rem] @4xl:leading-9">
                  <span aria-hidden className="text-[0.8125rem] font-semibold tracking-normal text-crux-text-secondary @4xl:text-[1.0625rem]">{i + 1}</span>
                  <span className="min-w-0">{name}</span>
                </h3>
                <p className="hidden text-[1.0625rem] leading-6 text-crux-text-secondary @4xl:block">{question}</p>
                <p className="mt-0.5 text-[0.875rem] leading-[1.3] @4xl:mt-1.5 @4xl:text-[1.0625rem] @4xl:leading-6">{found}</p>
                {ask && <p className="mt-1 text-[0.875rem] font-bold leading-[1.3] text-crux-ink @4xl:mt-2 @4xl:text-[1.0625rem] @4xl:leading-6">Ask: “{ask}”</p>}
                {door === "below" && <Door side="below" />}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-3 text-[0.75rem] leading-[1.45] text-crux-text-secondary @4xl:mt-4 @4xl:flex @4xl:items-center @4xl:justify-between @4xl:gap-10 @4xl:text-[0.875rem]">
          <div>
            <p className="text-[0.8125rem] text-crux-text-primary @4xl:text-[0.875rem]">RERA is the government office builders report to.</p>
            <p>Some courts are not searched yet. <span className="@min-[19.5rem]:whitespace-nowrap">This is not a valuation.</span></p>
            <p>Source: GujRERA filings, <span className="@min-[19.5rem]:whitespace-nowrap">as of 30 September 2026</span></p>
          </div>
          <ToBoxLink className="inline-flex min-h-11 shrink-0 items-center text-[0.9375rem] font-semibold text-crux-green-dark underline underline-offset-4">Check your project</ToBoxLink>
        </div>
      </div>
    </section>
  );
}
