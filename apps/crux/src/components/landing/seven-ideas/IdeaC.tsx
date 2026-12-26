import { C, CheckYours, Notes, type Check } from "./shared";

/** Top floor first, as the eye meets a building. Land is the ground. */
const FLOORS: Check[] = [C.courts, C.builder, C.neighbourhood, C.price, C.construction, C.paperwork, C.land];

function Floor({ check, level }: { check: Check; level: number }) {
  const open = Boolean(check.ask);
  return (
    <li className={`flex items-center gap-3 border-b-[5px] border-crux-ink lg:gap-5 ${open ? "px-1.5 lg:px-4 min-h-[74px] border-x-[8px] bg-white py-1.5 lg:min-h-[94px]" : "px-3.5 lg:px-6 min-h-[54px] border-b-crux-ink-raised bg-crux-ink py-1.5 text-crux-ink-text lg:min-h-[78px]"}`}>
      <span aria-hidden className={`w-4 shrink-0 text-[15px] font-semibold lg:w-7 lg:text-[20px] ${open ? "text-crux-text-secondary" : "text-crux-mint"}`}>{level}</span>
      <div className="min-w-0 flex-1 lg:grid lg:grid-cols-[220px_1fr] lg:items-center">
        <p className="text-[18px] font-bold leading-[22px] tracking-[-0.02em] lg:text-[26px] lg:leading-8">{check.name}</p>
        <div className="text-[14px] leading-[18px] lg:text-[18px] lg:leading-[26px]">
          <p>{check.found}</p>
          {check.ask && <p className="font-semibold text-crux-green-dark">Ask: “{check.ask}”</p>}
        </div>
      </div>
      {!open && (
        <span aria-hidden className="flex shrink-0 gap-1.5">
          <span className="h-6 w-3.5 bg-crux-mint lg:h-9 lg:w-5" />
          <span className="h-6 w-3.5 bg-crux-mint lg:h-9 lg:w-5" />
        </span>
      )}
    </li>
  );
}

/** C. A building of seven floors. Finished floors look good in the records, bare ones are questions. */
export default function IdeaC() {
  return (
    <section aria-labelledby="idea-c" className="flex min-h-svh items-center bg-white py-5 text-crux-text-primary">
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-10 lg:grid lg:grid-cols-[330px_1fr] lg:gap-12">
        <div className="lg:flex lg:flex-col">
          <h2 id="idea-c" className="text-[27px] font-bold leading-[1.08] tracking-[-0.035em] text-crux-ink sm:text-[46px]">A good home stands on seven things.</h2>
          <p className="mt-2 text-[15px] leading-[21px] lg:mt-6 lg:text-[20px] lg:leading-8">We check all seven. Finished floors look good in the records. Bare floors are for you to ask about.</p>
          <div className="hidden lg:mt-auto lg:block"><Notes /><CheckYours /></div>
        </div>
        <div className="mt-3 lg:mt-0">
          <div className="flex items-end gap-3 pl-4 lg:gap-6 lg:pl-10">
            <div>
              <p className="text-[62px] font-bold leading-[0.76] tracking-[-0.07em] text-crux-ink lg:text-[124px]">B+</p>
              <div aria-hidden className="mt-1.5 flex h-3 justify-around lg:h-5"><span className="w-1 bg-crux-ink" /><span className="w-1 bg-crux-ink" /></div>
            </div>
            <p className="pb-3 text-[14px] leading-5 text-crux-text-secondary lg:pb-6 lg:text-[18px]">Namuna Heights,<br />a made-up example</p>
            {/* The bare rods an unfinished top floor leaves standing. */}
            <div aria-hidden className="ml-auto flex h-6 items-end gap-1.5 pr-1 lg:h-11 lg:gap-2.5">{["h-full", "h-3/4", "h-full", "h-2/3"].map((h, i) => <span key={i} className={`w-0.5 bg-crux-ink ${h}`} />)}</div>
          </div>
          <ol className="border-t-[5px] border-crux-ink">{FLOORS.map((c, i) => <Floor key={c.name} check={c} level={7 - i} />)}</ol>
          <div aria-hidden className="-mx-5 h-[3px] bg-crux-ink lg:-mx-8" />
        </div>
        <div className="mt-3 lg:hidden"><Notes /><CheckYours /></div>
      </div>
    </section>
  );
}
