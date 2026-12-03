"use client";

import { motion, MotionConfig } from "framer-motion";

/**
 * The problem, stated plainly. No statistics: the percentages that used to sit
 * here were frozen measurements of a corpus that no longer exists, and they are
 * not shown again unless the backend computes them live.
 */

const VP = { once: true, margin: "-100px" } as const;

export default function ProblemSection() {
  return (
    <MotionConfig reducedMotion="user">
    {/* Forest ink: the one dark section on the page, spent on the one thing a
        reader has to leave with. */}
    <section id="the-problem" className="crux-frame surface-ink relative overflow-x-clip py-24 md:py-36">
      <div aria-hidden className="crux-plot opacity-60" />
      <div className="crux-container relative">
        <motion.h2
          className="t-h2 mx-auto max-w-[20ch] text-center text-crux-ink-text"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VP}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          Before you pay ₹50 lakh, there is no way to check the builder.
        </motion.h2>

        <motion.p
          className="mx-auto mt-10 max-w-[56ch] text-pretty text-center text-[16px] leading-relaxed text-crux-ink-muted md:mt-12 md:text-[18px]"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VP}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          What matters sits in builder filings, tribunal orders and insolvency
          records, scattered across portals that were never built to be read side by
          side. CRUX reads them together and turns what it finds into one grade.
        </motion.p>

        <motion.p
          className="t-voice mx-auto mt-14 max-w-[40ch] text-balance text-center text-[24px] leading-[1.3] text-crux-ink-text md:mt-16 md:text-[32px]"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VP}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        >
          RERA tells you a project is registered. It does not tell you it is safe. The
          filings that hold the answer are a dozen PDFs nobody reads.
        </motion.p>

        <p className="mx-auto mt-8 max-w-[70ch] text-center font-mono text-[11px] leading-relaxed text-crux-ink-muted">
          Source: GujRERA public records.
        </p>
      </div>
    </section>
    </MotionConfig>
  );
}
