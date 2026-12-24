"use client";

import Link from "next/link";
import { useEffect } from "react";
import { syncPreviewCookie, usePreviewAccount } from "./session";

/** Stands in for the page counter in the local preview only (see next.config.ts): a link to the list of pages. */
export function Analytics() {
  const account = usePreviewAccount();
  useEffect(syncPreviewCookie, [account]);
  return (
    <Link href="/preview-map" className="fixed right-0 top-20 z-[60] rounded-l-lg border border-r-0 border-crux-border bg-white px-1 py-3 text-[11px] font-medium leading-4 max-sm:px-0 max-sm:text-[10px] text-crux-text-secondary shadow-[var(--shadow-premium-sm)] [writing-mode:vertical-rl] hover:text-crux-green-dark print:hidden">
      {account ? "All pages, signed in" : "All pages"}
    </Link>
  );
}
