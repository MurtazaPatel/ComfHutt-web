"use client";

import { useRef, useSyncExternalStore } from "react";
import { useInView } from "framer-motion";

const noopSubscribe = () => () => {};

/**
 * One movement, once, when the piece is in view. The server's page, and a page whose scripts never arrive,
 * show the finished state; the styles do the same under reduced motion.
 */
export function usePlayedOnce<T extends HTMLElement>(amount: number) {
  const ref = useRef<T>(null);
  const seen = useInView(ref, { once: true, amount });
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return { ref, play: !hydrated ? "static" : seen ? "play" : "armed" } as const;
}
