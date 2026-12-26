"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { formatDate } from "@/components/fg1/format";
import { allowance, highMonth, resetClock } from "@/lib/ask/allowance";
import { usage } from "@/lib/ask/usage";
import { useWords } from "@/lib/ask/words";
import { live } from "@/lib/live/live";
import { Frame, Retry } from "./KeptViews";
import { PlotMap } from "./PlotMap";
import type { Viewer } from "./useKept";

/** The number first, then what it counts, read as one sentence. */
function Left({ count, children, more }: { count: number; children: ReactNode; more: ReactNode }) {
  return (
    <h2 className="flex min-w-0 items-center gap-4 text-[17px] font-semibold leading-6 text-crux-text-primary">
      <span className="min-w-[80px] shrink-0 text-[76px] font-semibold leading-[0.9] tracking-[-0.055em]">{count}</span>{" "}
      <span className="min-w-0">{children}<span className="mt-0.5 block text-[14px] font-normal leading-5 text-crux-text-secondary">{more}</span></span>
    </h2>
  );
}

const AGAIN_MS = 8_000;
/** How many questions are left today and this month, for everybody. Nothing here is counted by the page: it repeats what the service says. */
export function UsageView({ viewer, signInHref, onSignIn }: { viewer: Viewer; signInHref: string; onSignIn: () => void }) {
  const t = useWords();
  const state = useSyncExternalStore(usage.subscribe, usage.get, usage.server);
  const today = useSyncExternalStore(allowance.subscribe, allowance.get, allowance.server);
  const high = useSyncExternalStore(allowance.subscribe, highMonth.get, highMonth.server);
  const { efforts } = useSyncExternalStore(live.subscribe, live.get, live.server);
  useEffect(() => { void usage.refresh(1_000); }, []);

  // The server leaves a database that failed alone for five seconds. After a little more, the page asks again by itself.
  useEffect(() => {
    if (high?.left !== null) return;
    const timer = setTimeout(() => void usage.refresh(0), AGAIN_MS);
    return () => clearTimeout(timer);
  }, [high]);

  const known = state === "ready" && today;
  const returns = today && t.limit.returns({ clock: resetClock(today.resetsAt), date: formatDate(today.resetsAt, t) });
  const counted = known && high && !high.signIn ? high : null;
  return (
    <Frame view="usage">
      <div className="mt-6 max-w-[560px]" aria-busy={state === "reading"}>
        {/* Both have the height of the number, so the plan does not move when the count arrives. */}
        <div className="flex min-h-[72px] items-center" role="status">
          {known
            ? <Left count={today.left} more={<>{t.usage.perDay({ count: today.perDay })} {returns}</>}>{t.usage.today({ count: today.left })}</Left>
            : state === "away"
              ? <p className="text-[17px] font-semibold leading-6 text-crux-text-primary">{t.usage.away}</p>
              : <p className="text-[15px] leading-6 text-crux-text-secondary">{t.usage.reading}</p>}
        </div>

        <div className="-mx-4 mt-3 sm:mx-0">
          <PlotMap today={known ? { total: today.perDay, left: today.left } : { total: 10, left: null }} month={!known ? { total: 8, left: null } : counted ? { total: counted.perMonth, left: counted.left } : null} />
        </div>

        {state === "away" && <Retry onClick={() => void usage.refresh(0)} />}

        {counted && (
          <div className="mt-3 flex min-h-[72px] items-center">
            {counted.left === null
              ? <p className="text-[15px] leading-6 text-crux-text-primary">{t.usage.monthAway}</p>
              : <Left count={counted.left} more={<>{t.usage.perMonth({ count: counted.perMonth })} {t.usage.monthReturns({ date: formatDate(counted.resetsAt, t) })}{efforts?.high === false && ` ${t.usage.highResting}`}</>}>{t.usage.month({ count: counted.left })}</Left>}
          </div>
        )}
        {known && high?.signIn && (
          <p className="mt-4 text-[15px] leading-6 text-crux-text-primary">
            {t.usage.highSignIn}{" "}
            {viewer === "out" && <Link href={signInHref} prefetch={false} onClick={onSignIn} className="-my-3 inline-block py-3 font-medium text-crux-green-dark underline underline-offset-4">{t.common.signIn}</Link>}
          </p>
        )}
        {known && (
          <p className="mt-6 max-w-[56ch] border-t border-crux-line pt-5 text-[14px] leading-6 text-crux-text-secondary">
            {t.usage.rule({ high: today.uses.high })}{counted && viewer === "in" && ` ${t.usage.forAccount}`}
          </p>
        )}
      </div>
    </Frame>
  );
}
