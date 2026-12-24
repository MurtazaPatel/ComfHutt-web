"use client";

import { formatDate, formatNumber } from "@/components/fg1/format";
import type { Change, Snapshot } from "@/lib/ask/last-visit";
import { isTrial } from "@/lib/ask/trial";
import { useWords } from "@/lib/ask/words";
import type { Words } from "@/lib/ask/words/en";
import { recordsRead } from "@/lib/fg1/result";
import type { GradePayload } from "@/lib/fg1/types";
import { cn } from "@/lib/utils";

/** What is different, in plain words and without judging it. */
export function changeLine(change: Change, payload: GradePayload, t: Words): string {
  const { mine } = t;
  const both = <Value,>(label: string, { from, to }: { from: Value | null; to: Value | null }, write: (value: Value) => string, missing: string) =>
    mine.change({ label, from: from === null ? missing : write(from), to: to === null ? missing : write(to) });
  switch (change.kind) {
    case "grade":
      // A letter that was taken back is not repeated here either.
      if (change.to === null) return mine.gradeGone;
      return both(mine.grade, change, (letter: string) => (isTrial(payload.project.project_id) ? t.result.shortTrial({ letter }) : letter), t.result.notGraded);
    case "progress": return both(mine.workDone, change, (value: number) => mine.percent({ value }), mine.notInRecord);
    case "price": return both(t.card.price, change, (value: number) => t.card.pricePerSqft({ price: `₹${formatNumber(value)}` }), mine.notInRecord);
    case "check": return both(payload.checks.find(({ check_id }) => check_id === change.check)?.name ?? change.check, change, (score: number) => t.format.ofHundred({ score }), t.ready.notScored);
  }
}

const today = (at: string) => new Date(at).toDateString() === new Date().toDateString();

/** Both dates, always: when it was last on screen here, and when CRUX last read the records. */
export function WhatChanged({ before, payload, changes, className }: { before: Snapshot; payload: GradePayload; changes: Change[]; className?: string }) {
  const t = useWords();
  const date = formatDate(before.at, t);
  if (changes.length === 0) {
    return <p className={cn("text-[14px] leading-6 text-crux-text-secondary", className)}>{today(before.at) ? recordsRead(payload, t) : t.mine.noChange({ date, read: formatDate(payload.records_checked_at, t) })}</p>;
  }
  return (
    <div className={cn("text-[14px] leading-6", className)}>
      <p className="text-crux-text-secondary">{t.mine.since({ date })}</p>
      <ul className="text-crux-text-primary">
        {changes.map((change) => <li key={change.kind === "check" ? change.check : change.kind}>{changeLine(change, payload, t)}</li>)}
      </ul>
      <p className="text-crux-text-secondary">{recordsRead(payload, t)}</p>
    </div>
  );
}
