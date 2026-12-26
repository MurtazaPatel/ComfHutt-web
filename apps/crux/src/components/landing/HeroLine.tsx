"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import localFont from "next/font/local";

/** Inter bold, only the letters C R U X (1 KB), so the home always fits inside its U. */
const cruxName = localFont({ src: "./fonts/crux-name.woff2", weight: "700", display: "swap", adjustFontFallback: false, variable: "--font-crux-name" });

const FLOORS = [32, 40, 48, 56, 64];
/** Which rooms are lit, floor by floor: the balcony room, then the small window. */
const LIT = [[true, false], [true, true], [false, true], [true, false], [true, true]];

/** A block of homes standing in the U. Drawn on the letter's own grid: 100 units are 1em. */
function Home() {
  let lamp = 0;
  const light = (x: number, y: number, width: number, height: number) => (
    <rect x={x} y={y} width={width} height={height} className="hero-lamp fill-(--home-lamp)" style={{ "--lamp": lamp++ } as CSSProperties} />
  );
  return (
    <svg viewBox="0 0 100 100" aria-hidden focusable="false">
      <defs>
        <clipPath id="hero-u">
          <path d="M21.5 0V73.25C21.5 82 28 87.9 36.6 87.9S51.7 82 51.7 73.25V0z" />
        </clipPath>
      </defs>
      <g clipPath="url(#hero-u)">
        <g className="hero-home">
          <path d="M27 31.6v-4.32q0-1.68 2.25-1.68h3q2.25 0 2.25 1.68v4.32z" className="fill-crux-ink" />
          <rect x="24.5" y="32" width="20.5" height="40" className="fill-(--home-wall)" />
          {FLOORS.map((y, i) => (
            <g key={y}>
              <rect x="26.45" y={y + 2.08} width="6.35" height="5.92" className="fill-(--home-pane)" />
              {LIT[i][0] && light(26.45, y + 2.08, 6.35, 5.92)}
              <rect x="25.22" y={y + 4.96} width="8.81" height="3.04" className="fill-crux-green-mid" />
              <rect x="37.62" y={y + 2.16} width="4.51" height="4" className="fill-(--home-pane)" />
              {LIT[i][1] && light(37.62, y + 2.16, 4.51, 4)}
              <rect x="23.5" y={y - 0.56} width="22.5" height="1.12" className="fill-crux-green-deep" />
            </g>
          ))}
          <rect x="23.5" y="71.5" width="22.5" height="1.2" className="fill-crux-green-deep" />
          <rect x="24.5" y="72.5" width="20.5" height="9" className="fill-(--home-pane)" />
          {[24.5, 34, 43].map((x) => <rect key={x} x={x} y="72.5" width="2" height="9" className="fill-(--home-wall)" />)}
          <path d="M48.2 58C52.4 68.8 51.28 79.12 48.2 79.6C45.12 79.12 44 68.8 48.2 58z" className="fill-crux-green-mid" />
          <rect x="47.81" y="78.64" width=".78" height="3.36" className="fill-crux-ink" />
        </g>
        <rect x="20" y="81" width="34" height="8" className="fill-crux-green-dark" />
      </g>
    </svg>
  );
}

/**
 * The approved brand line with a home standing inside the name (founder's choice, 26 Dec 2026).
 * The letters are there from the first paint and stay the LCP element; only the home moves.
 *
 * On a wide screen it rises once at load. On a phone that moment is over while the page still loads, so there it
 * waits for the page, and plays again whenever the line comes back into view. The styles hold the waiting time for
 * a page whose scripts never arrive.
 */
export default function HeroLine() {
  const ref = useRef<HTMLHeadingElement>(null);
  const [show, setShow] = useState<"first" | "away" | "play">("first");

  useEffect(() => {
    const line = ref.current;
    if (!line) return;
    let watch: IntersectionObserver | undefined;
    let stopped = false;
    const begin = () => {
      // So late that the styles have begun by themselves: once is enough.
      if (stopped || Number(line.querySelector(".hero-home")?.getAnimations?.()[0]?.currentTime ?? 0) > 3500) return;
      watch = new IntersectionObserver(([entry]) => setShow(entry.isIntersecting ? "play" : "away"));
      watch.observe(line);
    };
    void (document.fonts?.ready ?? Promise.resolve()).then(begin);
    return () => {
      stopped = true;
      watch?.disconnect();
    };
  }, []);

  return (
    <h1 ref={ref} data-show={show} className={`hero-line ${cruxName.variable}`} aria-label="The CRUX of any property, in minutes">
      <span className="hero-line-the">The</span>{" "}
      <span className="hero-line-name" translate="no">
        CR<span className="hero-line-u">U<Home /></span>X
      </span>{" "}
      <span>
        of any <br className="hidden sm:inline" />property, <br />in minutes
      </span>
    </h1>
  );
}
