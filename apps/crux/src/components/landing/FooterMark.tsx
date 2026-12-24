"use client";

import { useRef } from "react";
import { motion, MotionConfig, useScroll, useTransform } from "framer-motion";

/** The oversized CRUX that closes the page, as on the live site: soft ink gradient, rising into place as the page ends.
 *  Sized in container units so it spans the content width on every screen and never pushes the page sideways. */
export default function FooterMark() {
  const markRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: markRef, offset: ["start end", "end end"] });
  const y = useTransform(scrollYProgress, [0, 1], ["45%", "0%"]);
  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden="true" className="crux-container pointer-events-none select-none">
        <div ref={markRef} className="overflow-hidden [container-type:inline-size]">
          <motion.span
            className="block whitespace-nowrap text-center font-black tracking-[-0.04em]"
            style={{
              y,
              fontSize: "36cqw",
              lineHeight: 0.74,
              marginBottom: "-0.05em",
              background: "linear-gradient(to bottom, rgba(9,9,11,0.11) 0%, rgba(9,9,11,0.04) 100%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            CRUX
          </motion.span>
        </div>
      </div>
    </MotionConfig>
  );
}
