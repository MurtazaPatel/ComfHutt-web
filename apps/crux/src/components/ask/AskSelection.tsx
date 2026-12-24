"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CHAT_HOME } from "@/config/ask";
import { handOff } from "@/lib/ask/handoff";
import { makeQuote, offerQuote, type Quote } from "@/lib/ask/quote";
import { activeWords, loadWords, subscribeLanguage } from "@/lib/ask/language";
import type { Words } from "@/lib/ask/words";

const WIDTH = 108;
const HEIGHT = 44;
const EDGE = 8;
/** Room for the handles a phone draws under a selection. */
const HANDLES = 26;
/** A phone sends no "finished": a selection that has not moved for this long counts as finished. */
const STILL_MS = 260;

type Place = { left: number; top: number };

const isField = (node: Element | null) => Boolean(node?.closest("input, textarea, select, [contenteditable=true]"));

/** Finished words inside a part of the page that can be asked about, or null. */
function selected(): { range: Range; quote: Quote } | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0 || isField(document.activeElement)) return null;
  const range = selection.getRangeAt(0);
  const from = range.commonAncestorContainer;
  const element = from instanceof Element ? from : from.parentElement;
  const region = element?.closest<HTMLElement>("[data-ask]");
  if (!region || isField(element)) return null;
  // The projects the words touch. Two of them, or none, and the question is about no single one.
  const own = element?.closest<HTMLElement>("[data-ask-project]");
  const touched = own ? [own] : Array.from(region.querySelectorAll<HTMLElement>("[data-ask-project]")).filter((item) => range.intersectsNode(item));
  const ids = new Set(touched.map((item) => item.dataset.askProject));
  const quote = makeQuote(selection.toString(), { type: "text" }, ids.size === 1 ? [...ids][0] || null : null);
  return quote && { range, quote };
}

function placeFor(range: Range, touch: boolean): Place | null {
  const rects = Array.from(range.getClientRects()).filter((rect) => rect.width > 1 && rect.height > 1);
  const view = window.visualViewport;
  const [width, height, offsetTop] = [document.documentElement.clientWidth, view?.height ?? window.innerHeight, view?.offsetTop ?? 0];
  const inView = rects.filter((rect) => rect.bottom > offsetTop && rect.top < offsetTop + height);
  const [first, last] = [inView[0], inView.at(-1)];
  if (!first || !last) return null;
  const composer = document.querySelector("#search")?.getBoundingClientRect();
  const floor = composer && composer.top > height * 0.5 ? Math.min(composer.top, offsetTop + height) : offsetTop + height;
  const left = Math.max(EDGE, Math.min((touch ? last.left + last.width / 2 : last.right) - WIDTH / 2, width - WIDTH - EDGE));
  const below = last.bottom + (touch ? HANDLES : EDGE);
  if (below + HEIGHT <= floor - EDGE) return { left, top: below };
  // The system's own menu sits above a selection on a phone, so there the button waits above the box instead.
  if (touch) return { left: (width - WIDTH) / 2, top: floor - HEIGHT - EDGE };
  return { left, top: Math.max(offsetTop + EDGE, first.top - HEIGHT - EDGE) };
}

/**
 * "Ask CRUX" beside words someone has selected, anywhere marked `data-ask`. It attaches them to the question box
 * and sends nothing. One of these per page: it does no work while a selection is still being dragged.
 */
export function AskSelection() {
  // On every page, so it carries no words of its own: the chat's, or English fetched when something is first selected.
  const active = useSyncExternalStore(subscribeLanguage, activeWords, () => null);
  const [english, setEnglish] = useState<Words | null>(null);
  const t = active ?? english;
  const router = useRouter();
  const [shown, setShown] = useState<Place | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const range = useRef<Range | null>(null);
  const touch = useRef(false);

  const hide = useCallback(() => { range.current = null; setShown(null); }, []);

  useEffect(() => {
    let pressed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    const settle = () => {
      const found = selected();
      const place = found && placeFor(found.range, touch.current);
      range.current = place ? found.range : null;
      setShown(place);
      if (place && !activeWords()) void loadWords("en").then(setEnglish, () => {});
    };
    const later = (ms: number) => { clearTimeout(timer); timer = setTimeout(settle, ms); };
    const onDown = (event: PointerEvent) => {
      if (button.current?.contains(event.target as Node)) return;
      touch.current = event.pointerType !== "mouse";
      pressed = event.pointerType === "mouse";
      clearTimeout(timer);
      if (range.current) hide();
    };
    const onUp = () => { if (pressed) { pressed = false; later(0); } };
    const onChange = () => { if (!pressed) later(STILL_MS); };
    // Scrolling moves the words, so the button follows them and leaves with them.
    const onMove = () => {
      if (!range.current || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const place = range.current && placeFor(range.current, touch.current);
        if (place) setShown(place);
        else hide();
      });
    };
    const onKey = (event: KeyboardEvent) => {
      if (!range.current) return;
      if (event.key === "Escape") {
        hide();
        window.getSelection()?.removeAllRanges();
      } else if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey && document.activeElement !== button.current) {
        event.preventDefault();
        button.current?.focus();
      }
    };
    document.addEventListener("selectionchange", onChange);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onUp, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("scroll", onMove, { capture: true, passive: true });
    window.addEventListener("resize", onMove);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", onChange);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [hide]);

  const ask = () => {
    const quote = selected()?.quote;
    hide();
    if (!quote) return;
    window.getSelection()?.removeAllRanges();
    if (offerQuote(quote)) return;
    // Another page: the words go along in memory, never in the address.
    handOff({ quote });
    router.push(CHAT_HOME);
  };

  return (
    <>
      {shown && t && (
        <button
          ref={button}
          type="button"
          lang={t.language.tag}
          // Pressing it must not clear the words it is about.
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={ask}
          style={{ left: shown.left, top: shown.top, width: WIDTH, height: HEIGHT }}
          className="ask-in fixed z-50 flex touch-manipulation select-none items-center justify-center rounded-full border border-crux-border bg-white text-[14px] font-semibold text-crux-green-dark shadow-[var(--shadow-premium-lg)] hover:bg-crux-green-tint focus-visible:rounded-full"
        >
          <span aria-hidden>{t.common.askCrux}</span><span className="sr-only">{t.common.askCruxAbout({ subject: t.box.selected })}</span>
        </button>
      )}
      <p role="status" className="sr-only">{shown && t ? t.box.selectedHint : ""}</p>
    </>
  );
}
