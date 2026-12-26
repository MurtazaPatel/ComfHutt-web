"use client";

import { MotionConfig } from "framer-motion";
import Link from "next/link";
import { useAccountSignature } from "@/hooks/useAccountSignature";
import HeroBox from "@/components/landing/HeroBox";
import { CHAT_HOME } from "@/config/ask";
import { withReturn } from "@/lib/auth/return-path";
import ScrollProgress from "@/components/motion/ScrollProgress";
import HeroLight from "@/components/landing/HeroLight";
import HeroLine from "@/components/landing/HeroLine";

const NAV_LINK =
  "text-[13px] text-crux-text-secondary hover:text-crux-text-primary transition-colors duration-200 motion-reduce:transition-none font-medium no-underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crux-green focus-visible:ring-offset-2";

export default function HeroSection() {
  const isSignedIn = Boolean(useAccountSignature());
  // reducedMotion="user" is set here, per section, rather than once around the
  // page: page.tsx is a server component owned elsewhere, and a landing section
  // that animates has to honour the preference on its own.
  return (
    <MotionConfig reducedMotion="user">
      <ScrollProgress />
      <section
        id="hero"
        className="relative isolate flex w-full flex-col overflow-hidden bg-background has-[[data-hero-open]]:z-10 has-[[data-hero-open]]:overflow-visible"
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
      </section>
    </MotionConfig>
  );
}
