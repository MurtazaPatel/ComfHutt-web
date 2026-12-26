"use client";

import { useRef, useSyncExternalStore } from "react";
import { motion, MotionConfig, useInView, type Variants } from "framer-motion";
import Link from "next/link";
import { useAccountSignature } from "@/hooks/useAccountSignature";
import HeroBox from "@/components/landing/HeroBox";
import { CHAT_HOME } from "@/config/ask";
import { CGM21_CHECKS } from "@/content/cgm21";
import { withReturn } from "@/lib/auth/return-path";
import ScrollProgress from "@/components/motion/ScrollProgress";
import HeroLight from "@/components/landing/HeroLight";
import HeroLine from "@/components/landing/HeroLine";
import { HeroExample } from "@/components/landing/example";

/**
 * An illustration of the grade surface, labelled as one.
 *
 * Every figure below is invented, which is why the frame says so twice: a badge
 * in the chrome and a line under the card. The checks are the seven CRUX runs today,
 * and one is left unscored because that is what a real record often looks like.
 */
const EXAMPLE_VERDICTS: Record<(typeof CGM21_CHECKS)[number]["code"], string> = {
  L: "Some courts not searched",
  D: "On its filed pace",
  B: "5 of 6 finished",
  C: "Filings current",
  X: "Daily needs within 1 km",
  P: "Close to similar projects",
  Z: "Not scored",
};

const mockupVariants: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.35 },
  },
};

const NAV_LINK =
  "text-[13px] text-crux-text-secondary hover:text-crux-text-primary transition-colors duration-200 motion-reduce:transition-none font-medium no-underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crux-green focus-visible:ring-offset-2";

const noopSubscribe = () => () => {};

export default function HeroSection() {
  const isSignedIn = Boolean(useAccountSignature());
  // The card's "being read" sequence: a reading line, the verdicts filing in,
  // the grade stamping down. It plays when the card scrolls into view rather
  // than on load, because on most screens the card starts below the fold.
  //
  //   static — server render and no-JS: everything visible, nothing animates.
  //   armed  — hydrated but not yet seen: the parts that will animate wait hidden.
  //   play   — in view: the sequence runs once.
  const cardRef = useRef<HTMLDivElement>(null);
  const cardSeen = useInView(cardRef, { once: true, amount: 0.45 });
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const phase = !hydrated ? "static" : cardSeen ? "play" : "armed";
  const armed = phase === "armed" ? "opacity-0" : "";

  // reducedMotion="user" is set here, per section, rather than once around the
  // page: page.tsx is a server component owned elsewhere, and a landing section
  // that animates has to honour the preference on its own.
  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      <section
        id="hero"
        className="relative isolate flex w-full flex-col overflow-hidden bg-background"
        style={{ minHeight: "100svh" }}
      >
        <HeroLight />

        {/* Navbar */}
        <nav className="hero-nav sticky top-0 z-50 w-full">
          <div className="crux-container flex items-center justify-between py-3">
            <Link
              href="/"
              className="flex min-h-11 items-center no-underline group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crux-green focus-visible:ring-offset-2"
            >
              {/* The hut stands on CRUX's line. The logo's letters end 27% above the hut's foot, so “by” is lifted to meet them. */}
              <span className="flex items-baseline gap-2.5">
                <span
                  className="font-bold text-crux-text-primary tracking-tight transition-colors motion-reduce:transition-none group-hover:text-crux-green-mid"
                  style={{ fontSize: 20 }}
                >
                  CRUX
                </span>
                <span className="flex items-baseline gap-1.5">
                  <span className="relative -top-[3.5px] text-[10px] text-crux-text-muted">by</span>
                  {/* A 13px inline SVG wordmark: next/image would add a request and a
                      layout wrapper for no gain at this size. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/comfhutt-logo.svg"
                    alt="ComfHutt"
                    className="opacity-50 transition-opacity motion-reduce:transition-none group-hover:opacity-80"
                    style={{ height: 13, width: "auto" }}
                  />
                </span>
              </span>
            </Link>

            <div className="hidden lg:flex items-center gap-8">
              <a href="#how-it-works" className={NAV_LINK}>
                How it works
              </a>
              <a href="#features" className={NAV_LINK}>
                What we check
              </a>
              <a href="#pricing" className={NAV_LINK}>
                Pricing
              </a>
            </div>

            <div className="flex items-center gap-2">
              <Link
                prefetch={false}
                href={isSignedIn ? `${CHAT_HOME}/saved` : withReturn("/signin", CHAT_HOME)}
                className="inline-flex min-h-11 items-center px-3 text-[14px] font-medium text-crux-text-secondary transition-colors hover:text-crux-text-primary motion-reduce:transition-none"
              >
                {isSignedIn ? "Saved projects" : "Sign in"}
              </Link>
              {/* On a phone the same button is already in view under the box. */}
              <Link href={CHAT_HOME} className="btn-crux btn-crux--outline btn-crux--sm hidden! min-h-11! sm:inline-flex!">
                Grade a project
              </Link>
            </div>
          </div>
        </nav>

        {/* One line, one moment, one box. The headline is the approved brand line. */}
        <div className="relative z-20 flex flex-1 flex-col items-center justify-center hero-mid px-4 pb-16 text-center sm:pb-20">
          <HeroLine />

          <p className="anim mt-6 text-[17px] leading-7 text-crux-green-deep sm:mt-7 sm:text-[20px]" style={{ animationDelay: "0.08s" }}>
            Check an Ahmedabad project before you pay the token.
          </p>

          <div className="anim relative z-20 mt-9 w-full sm:mt-10" style={{ animationDelay: "0.16s" }}>
            <HeroBox />
          </div>
        </div>

        {/* Illustration of the grade surface, or the option chosen for this build (components/landing/example). */}
        {HeroExample ? <HeroExample /> : (
        <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6">
          <motion.div
            className="relative rounded-t-[20px] border border-b-0 border-crux-border shadow-[var(--shadow-premium-lg)] overflow-hidden bg-white"
            variants={mockupVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Frame chrome. The EXAMPLE badge sits in the chrome so it travels with
                any screenshot of this section. */}
            <div className="w-full h-11 bg-crux-bg-secondary border-b border-crux-border flex items-center justify-between px-4 gap-3">
              <div className="px-3 py-1 bg-white border border-crux-border rounded-md text-[10px] text-crux-text-muted font-mono truncate">
                crux.comfhutt.com
              </div>
              <span className="t-eyebrow shrink-0 rounded-full bg-crux-ink px-2.5 py-1.5 text-[10px] text-crux-ink-text">
                Example
              </span>
            </div>

            <div ref={cardRef} className="relative bg-crux-bg-primary p-4 sm:p-7">
              {/* One pass of a reading line: the record being read before the
                  grade lands. Decorative, and gone under reduced motion. */}
              {phase === "play" && (
                <div
                  aria-hidden
                  className="anim-scan pointer-events-none absolute inset-0 z-10 border-b border-crux-green"
                  style={{
                    animationDelay: "0.15s",
                    background:
                      "linear-gradient(to bottom, transparent 70%, rgba(16,185,129,0.14) 100%)",
                  }}
                />
              )}
              <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-7">
                {/* Letter first, then how much of the record stands behind it. */}
                <div className="flex items-center gap-4 sm:flex-col sm:items-start">
                  <div
                    className={`${phase === "play" ? "anim-stamp" : armed} flex h-24 w-24 items-center justify-center rounded-[var(--radius-card)] border border-crux-green/30 bg-crux-green-tint shadow-[var(--shadow-premium-sm)] motion-reduce:opacity-100`}
                    style={{ animationDelay: "1.35s" }}
                  >
                    <span className="text-[42px] font-extrabold leading-none tracking-[-0.04em] text-crux-green-dark">
                      B+
                    </span>
                  </div>
                  <div>
                    <p className="text-[12px] text-crux-text-secondary">
                      6 of 7 checks scored
                    </p>
                  </div>
                </div>

                {/* The seven modules, named as the seven checks below name them. */}
                <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-crux-border bg-crux-border md:grid-cols-2">
                  {CGM21_CHECKS.map(({ code, name }, i) => (
                    <li
                      key={code}
                      className="crux-row flex items-center justify-between gap-3 bg-white px-3.5 py-2.5 md:last:col-span-2"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden
                          className="crux-row-tile flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded bg-crux-green-tint font-mono text-[9px] font-semibold text-crux-green-dark"
                        >
                          {code}
                        </span>
                        {/* Wraps rather than truncates: a module name cut to "Develo…" on a
                            320px screen tells the reader nothing. */}
                        <span className="text-[11px] leading-tight text-crux-text-secondary">
                          {name}
                        </span>
                      </span>
                      {/* The verdicts file in behind the reading line. */}
                      <span
                        className={`${phase === "play" ? "anim" : armed} shrink-0 text-[11px] font-medium text-crux-text-primary motion-reduce:opacity-100`}
                        style={{ animationDelay: `${0.4 + i * 0.12}s` }}
                      >
                        {EXAMPLE_VERDICTS[code]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-crux-text-muted">
                Illustration only. Not a real project, and not a real grade — every
                figure here is invented to show the layout.
              </p>
            </div>

            {/* Bottom fade into the next section */}
            <div
              className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
              style={{
                background:
                  "linear-gradient(to bottom, transparent 0%, var(--color-crux-bg-primary) 100%)",
              }}
            />
          </motion.div>
        </div>
        )}
      </section>
    </MotionConfig>
  );
}
