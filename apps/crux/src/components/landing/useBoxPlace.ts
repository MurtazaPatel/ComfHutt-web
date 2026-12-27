"use client";

import { useEffectEvent, useLayoutEffect, type RefObject } from "react";

/** A phone, upright or on its side: too little room for a list under the box where it stands. */
const PHONE = "(max-width: 639.98px), (max-height: 559.98px)";
const MOUSE = "(hover: hover) and (pointer: fine)";
const GAP = 8;
const EDGE = 10;
/** Two names and the heading, on the smallest window there is. */
const LEAST = 140;

/** With a mouse the list may open as soon as the box is used. By touch the keyboard comes up then, so it waits to be asked for. */
export const opensOnFocus = () => window.matchMedia(MOUSE).matches && !window.matchMedia(PHONE).matches;

/** Android's Back button, without an entry in the history. Not in every browser yet, nor in TypeScript. */
type CloseWatcherClass = new () => EventTarget & { destroy: () => void };

/**
 * Where the box and its list stand while the list is open. On a phone the box goes up under the menu and a plain
 * sheet covers the page (.hero-sheet); elsewhere the box stays. The list gets the height that is really in view,
 * also above a keyboard. Written as CSS variables on `wrap`, which itself never moves; `box` does.
 */
export function useBoxPlace(wrap: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null>, open: boolean, onBack: () => void) {
  const back = useEffectEvent(onBack);

  useLayoutEffect(() => {
    const outer = wrap.current;
    const inner = box.current;
    const hero = outer?.closest("section");
    if (!open || !outer || !inner || !hero) return;
    const view = window.visualViewport;

    const place = () => {
      if (view && view.scale > 1.01) return; // Pinch-zoom is left alone.
      const phone = window.matchMedia(PHONE).matches;
      const rest = outer.getBoundingClientRect();
      const viewTop = view?.offsetTop ?? 0;
      const viewEnd = viewTop + (view?.height ?? window.innerHeight);
      const menuEnd = hero.querySelector("nav")?.getBoundingClientRect().bottom ?? 0;
      const top = phone ? Math.max(menuEnd, viewTop) + GAP / 2 : rest.top;
      const end = phone ? viewEnd : Math.min(viewEnd, hero.getBoundingClientRect().bottom);
      outer.toggleAttribute("data-up", phone);
      outer.style.setProperty("--hero-up", `${top - rest.top}px`);
      outer.style.setProperty("--hero-room", `${Math.max(LEAST, end - EDGE - top - inner.offsetHeight - GAP)}px`);
      outer.style.setProperty("--hero-x", `${-rest.left}px`);
      outer.style.setProperty("--hero-y", `${-rest.top}px`);
    };

    place();
    const size = new ResizeObserver(place); // The box grows with a long question.
    size.observe(inner);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    view?.addEventListener("resize", place);
    view?.addEventListener("scroll", place);

    const Watcher = (window as { CloseWatcher?: CloseWatcherClass }).CloseWatcher;
    const watcher = Watcher && outer.hasAttribute("data-up") ? new Watcher() : null;
    watcher?.addEventListener("close", () => back());

    return () => {
      size.disconnect();
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      view?.removeEventListener("resize", place);
      view?.removeEventListener("scroll", place);
      watcher?.destroy();
      outer.removeAttribute("data-up");
      outer.style.removeProperty("--hero-up");
    };
  }, [box, open, wrap]);
}
