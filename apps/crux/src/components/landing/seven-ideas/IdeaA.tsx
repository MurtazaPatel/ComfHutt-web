import { C, CheckYours, Notes, type Check } from "./shared";

const DONE: Check[] = [C.price, C.construction, C.neighbourhood, C.paperwork];
const YOURS: Check[] = [C.land, C.builder, C.courts];

/** A drawn box. Ticked by CRUX, or left open for the buyer. */
function Box({ ticked }: { ticked: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 36 36" className="-mt-1 h-9 w-9 shrink-0 overflow-visible sm:h-11 sm:w-11" fill="none">
      <rect x="4" y="8" width="24" height="24" rx="2" className="stroke-crux-ink" strokeWidth="2.25" />
      {ticked && <path d="M9 19.5c2.6 2 4.6 4.4 6.2 7.4C19.4 17.5 25.5 9.5 35 3" className="stroke-crux-green" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

function Row({ check }: { check: Check }) {
  return (
    <li className="flex gap-3 py-[6px] sm:gap-5 sm:py-[13px]">
      <Box ticked={!check.ask} />
      <div className="min-w-0 sm:grid sm:flex-1 sm:grid-cols-[230px_1fr] sm:items-baseline">
        <p className="text-[20px] font-bold leading-6 tracking-[-0.02em] text-crux-ink sm:text-[26px] sm:leading-8">{check.name}</p>
        <div className="text-[15px] leading-[21px] sm:text-[19px] sm:leading-7">
          <p>{check.found}</p>
          {check.ask && <p className="font-semibold text-crux-green-dark">Ask: “{check.ask}”</p>}
        </div>
      </div>
    </li>
  );
}

/** A. The checklist before the token: CRUX has ticked four, three are left for the buyer to ask. */
export default function IdeaA() {
  return (
    <section aria-labelledby="idea-a" className="flex min-h-svh items-center bg-white py-5 text-crux-text-primary">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-10 lg:grid lg:grid-cols-[370px_1fr] lg:gap-14">
        <div className="lg:flex lg:flex-col">
          <h2 id="idea-a" className="text-[28px] font-bold leading-[1.08] tracking-[-0.035em] text-crux-ink sm:text-[46px]">Seven things to check before you pay the token.</h2>
          <div className="mt-4 flex items-center gap-4 lg:mt-10 lg:block">
            <p className="text-[60px] font-bold leading-[0.8] tracking-[-0.07em] text-crux-ink lg:text-[150px]">B+</p>
            <div className="text-[15px] leading-[21px] lg:mt-7 lg:text-[18px] lg:leading-7">
              <p className="text-crux-text-secondary">Namuna Heights, <span className="whitespace-nowrap">a made-up example</span></p>
              <p className="font-semibold">We ticked four. Ask about three.</p>
            </div>
          </div>
          <div className="hidden lg:mt-auto lg:block"><Notes /><CheckYours /></div>
        </div>
        <div className="mt-4 lg:mt-0">
          <p className="text-[14px] text-crux-text-secondary sm:text-[16px]">Good in the records</p>
          <ul>{DONE.map((c) => <Row key={c.name} check={c} />)}</ul>
          <p className="mt-2 border-t-2 border-crux-ink pt-3 text-[14px] text-crux-text-secondary sm:mt-4 sm:pt-5 sm:text-[16px]">Still open. Ask the builder.</p>
          <ul>{YOURS.map((c) => <Row key={c.name} check={c} />)}</ul>
        </div>
        <div className="mt-2 lg:hidden"><Notes /><CheckYours /></div>
      </div>
    </section>
  );
}
