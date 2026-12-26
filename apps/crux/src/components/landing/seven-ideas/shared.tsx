/** IDEAS ONLY, not for the live site. The words come from ExampleReport.tsx, shortened. The project is made up. */
export type Check = { name: string; question: string; found: string; ask?: string };

export const C = {
  price: { name: "Price", question: "Is it fair for this area?", found: "In the fair range for projects nearby." },
  construction: { name: "Construction", question: "How much is built?", found: "74% built, the builder told RERA." },
  neighbourhood: { name: "Neighbourhood", question: "Are daily needs close by?", found: "Daily needs are close by, on the map." },
  paperwork: { name: "Paperwork", question: "Are the main papers there?", found: "The main papers are with RERA." },
  land: { name: "Land", question: "Can every flat be built now?", found: "24 of the 64 flats can’t be built yet.", ask: "Is my flat one of them?" },
  builder: { name: "Builder", question: "Have they finished homes before?", found: "RERA shows no other project by this firm.", ask: "Which projects have you finished?" },
  courts: { name: "Courts", question: "Are there any court cases?", found: "No confirmed case. Some courts not searched.", ask: "Can you list any cases in writing?" },
} satisfies Record<string, Check>;

export function Notes({ className = "" }: { className?: string }) {
  return (
    <div className={`text-[12px] leading-[18px] text-crux-text-secondary sm:text-[14px] ${className}`}>
      <p>Some courts are not searched yet. <span className="whitespace-nowrap">This is not a valuation.</span></p>
      <p>Source: GujRERA filings, <span className="whitespace-nowrap">as of 30 September 2026</span></p>
    </div>
  );
}

export function CheckYours() {
  return <a href="#search" className="inline-flex min-h-11 items-center text-[15px] font-semibold text-crux-green-dark underline underline-offset-4">Check your project</a>;
}
