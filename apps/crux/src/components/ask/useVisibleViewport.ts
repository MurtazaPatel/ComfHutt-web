"use client";

import { useEffect, type RefObject } from "react";

/**
 * Keep a fixed screen inside the part of the page the phone keyboard leaves
 * visible. Dynamic viewport units cover the browser bars; only visualViewport
 * reports the keyboard on iOS. Pinch-zoom is left alone.
 *
 * A height is written down only while something really covers the page. At any
 * other time CSS (100dvh) decides, so a browser that shows its toolbar without
 * reporting a new size cannot leave the question box below the window.
 */
export function useVisibleViewport(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = ref.current;
    if (!active || !viewport || !element) return;
    const update = () => {
      if (viewport.scale > 1.01) return;
      element.style.removeProperty("--ask-height");
      element.style.removeProperty("--ask-top");
      if (element.getBoundingClientRect().height - viewport.height <= 1) return;
      element.style.setProperty("--ask-height", `${viewport.height}px`);
      element.style.setProperty("--ask-top", `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      element.style.removeProperty("--ask-height");
      element.style.removeProperty("--ask-top");
    };
  }, [active, ref]);
}
