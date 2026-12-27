"use client";

import type { MouseEvent, ReactNode } from "react";

/** The hero's box takes the cursor. Without scripts the link still leads up to it. */
function toBox(event: MouseEvent) {
  const box = document.querySelector<HTMLTextAreaElement>("#search textarea");
  if (!box) return;
  event.preventDefault();
  // Focus inside the touch itself, or a phone will not open its keyboard.
  box.focus({ preventScroll: true });
  document.getElementById("hero")?.scrollIntoView();
}

export default function ToBoxLink({ className, children }: { className: string; children: ReactNode }) {
  return <a href="#search" onClick={toBox} className={className}>{children}</a>;
}
