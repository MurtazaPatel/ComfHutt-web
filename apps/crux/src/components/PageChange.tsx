/// <reference types="react/canary" />
"use client";

import { useEffect, useState, useTransition, ViewTransition, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { ComfHuttMark } from "@/components/brand/ComfHuttMark";
import { pageShown, watchPageChange } from "@/lib/page-change";

/** The middle of the part that is about to change: beside the sidebar where there is one. */
function middle(): number {
  const box = document.querySelector("main")?.getBoundingClientRect();
  return box && box.width > 0 ? box.left + box.width / 2 : window.innerWidth / 2;
}

/**
 * Moving from one page to another.
 *
 * The new page fades in over the old one as soon as it is ready (globals.css). Whatever both pages have in the same
 * place looks still. If it is not ready after a moment, the ComfHutt mark says so, and leaves with the same fade.
 * Nothing here waits for anything: a browser without these fades simply changes the page.
 */
export function PageChange() {
  const [pending, startTransition] = useTransition();
  const [change, setChange] = useState(0);
  const [at, setAt] = useState<number | null>(null);

  const pathname = usePathname();
  useEffect(() => { pageShown(pathname); }, [pathname]);

  useEffect(() => watchPageChange(() => {
    setAt(middle());
    // Started together with the move itself, so it is pending exactly until the new page is on the screen.
    startTransition(() => setChange((count) => count + 1));
  }), []);

  return (
    <>
      {/* It draws nothing. A new one arriving with a page is what makes React fade the whole screen, and only then. */}
      <ViewTransition key={change} default="none"><span hidden /></ViewTransition>
      {pending && at !== null && (
        <div aria-hidden data-testid="page-wait" className="page-wait" style={{ "--at": `${at}px` } as CSSProperties}>
          <span className="page-wait-mark"><ComfHuttMark className="h-7 w-7" /><i /></span>
        </div>
      )}
    </>
  );
}
