"use client";

import type { KeptPlace } from "@/lib/ask/kept";
import { useWords } from "@/lib/ask/words";
import { cn } from "@/lib/utils";

/** Where the list on this screen is kept, said only as far as it is known. The account is named once it has confirmed. */
export function KeptWhere({ place, className }: { place: KeptPlace; className?: string }) {
  const { kept: t } = useWords();
  const line = place.tabOnly && place.unsent > 0 ? t.tabOnly : { reading: t.reading, account: t.inAccount, sending: t.sending, waiting: t.waiting, stale: t.stale }[place.where];
  return <p className={cn("max-w-[62ch] text-[14px] leading-6 text-crux-text-secondary", className)}>{line}{place.refused > 0 && ` ${t.refused({ count: place.refused })}`}</p>;
}
