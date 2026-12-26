import { C, CheckYours, Notes, type Check } from "./shared";

/** Rooms of one flat. Places are for the phone plan, then the computer plan. */
const ROOMS: { check: Check; place: string; door?: string; top?: boolean }[] = [
  { check: C.price, place: "col-span-5 lg:col-span-1 lg:col-start-1 lg:row-start-1 lg:row-span-5", door: "" },
  { check: C.construction, place: "col-span-7 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:row-span-4", door: "lg:hidden" },
  { check: C.neighbourhood, place: "col-span-7 lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:row-span-4", door: "hidden lg:block" },
  { check: C.paperwork, place: "col-span-5 lg:col-span-1 lg:col-start-3 lg:row-start-5 lg:row-span-3" },
  { check: C.land, place: "col-span-12 lg:col-span-1 lg:col-start-1 lg:row-start-6 lg:row-span-7", top: true, door: "lg:hidden" },
  { check: C.builder, place: "col-span-6 lg:col-span-1 lg:col-start-2 lg:row-start-5 lg:row-span-8", top: true, door: "" },
  { check: C.courts, place: "col-span-6 lg:col-span-1 lg:col-start-3 lg:row-start-8 lg:row-span-5", top: true, door: "" },
];

/** A door as a house plan draws it: a gap in the wall, the door, and the curve it swings through. */
function Door({ top, className }: { top?: boolean; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 30 36" fill="none" className={`absolute right-3 h-9 w-[30px] lg:right-8 lg:h-[60px] lg:w-[50px] ${top ? "-top-1.5 lg:-top-2" : "-bottom-1.5 -scale-y-100 lg:-bottom-2"} ${className}`}>
      <rect width="30" height="6" className="fill-white" />
      <path d="M29 6v28" className="stroke-crux-ink" strokeWidth="2" />
      <path d="M1 6a28 28 0 0 0 28 28" className="stroke-crux-ink" strokeWidth="1" />
    </svg>
  );
}

/** Windows in the outer wall. */
function Windows() {
  return (
    <>
      {["left-[12%] w-[16%] -top-[4px]", "left-[60%] w-[22%] -top-[4px]", "left-[14%] w-[20%] -bottom-[4px]", "left-[66%] w-[18%] -bottom-[4px]"].map((at) => (
        <span key={at} aria-hidden className={`absolute h-[2px] bg-white ${at}`} />
      ))}
      {["top-[24%] h-[10%] -left-[4px]", "top-[52%] h-[12%] -right-[4px]"].map((at) => (
        <span key={at} aria-hidden className={`absolute w-[2px] bg-white ${at}`} />
      ))}
    </>
  );
}

/** B. The plan of a flat, with seven rooms. Each room is a check. */
export default function IdeaB() {
  return (
    <section aria-labelledby="idea-b" className="flex min-h-svh items-center bg-white py-6 text-crux-text-primary">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-10">
        <div className="lg:flex lg:items-end lg:justify-between">
          <h2 id="idea-b" className="text-[27px] font-bold leading-[1.08] tracking-[-0.035em] text-crux-ink sm:max-w-[17ch] sm:text-[46px]">Seven things the sample flat can’t show you.</h2>
          <div className="mt-4 flex items-center gap-4 lg:mt-0 lg:gap-6">
            <p className="text-[60px] font-bold leading-[0.8] tracking-[-0.07em] text-crux-ink lg:text-[120px]">B+</p>
            <div className="text-[15px] leading-[21px] lg:text-[18px] lg:leading-7">
              <p className="text-crux-text-secondary">Namuna Heights, <span className="whitespace-nowrap">a made-up example</span></p>
              <p className="font-semibold">Grey rooms: ask the builder.</p>
            </div>
          </div>
        </div>
        <div className="relative mt-5 border-[6px] border-crux-ink lg:mt-8">
          <Windows />
          <ul className="grid grid-cols-12 gap-1.5 bg-crux-ink lg:h-[540px] lg:grid-cols-[1.1fr_1fr_1fr] lg:grid-rows-12">
          {ROOMS.map(({ check, place, door, top }) => (
            <li key={check.name} className={`relative p-3 pb-4 lg:px-6 lg:py-5 ${check.ask ? "bg-white" : "bg-white"} ${place}`}>
              {check.ask && <span aria-hidden className="absolute inset-0 bg-crux-border/70" />}
              {door !== undefined && <Door top={top} className={door} />}
              <p className="relative text-[19px] font-bold leading-6 tracking-[-0.025em] text-crux-ink lg:text-[32px] lg:leading-9">{check.name}</p>
              <p className="relative hidden text-[19px] leading-7 text-crux-text-secondary lg:mt-1 lg:block">{check.question}</p>
              <p className="relative mt-1 text-[14px] leading-[19px] lg:text-[18px] lg:leading-[26px]">{check.found}{check === C.land && <span className="hidden lg:inline"> Another plot has to get its permission first.</span>}</p>
              {check.ask && <p className="relative mt-1 text-[14px] font-semibold leading-[19px] text-crux-green-dark lg:mt-2 lg:text-[18px] lg:leading-[26px]">Ask: “{check.ask}”</p>}
            </li>
          ))}
          </ul>
        </div>
        <div className="mt-4 lg:mt-5 lg:flex lg:items-center lg:justify-between"><Notes /><CheckYours /></div>
      </div>
    </section>
  );
}
