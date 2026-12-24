"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

const SPRING = { stiffness: 60, damping: 22, mass: 1 };

/**
 * The chat's living wash behind the hero, plus one light that leans after the pointer. It listens on its
 * parent, so it can lie behind the content. Transform and opacity only; no pointer light on touch or with
 * reduced motion. Leaving the box in focus opens the glow, exactly as in the chat (.ask-glow).
 */
export default function HeroLight() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const on = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const opacity = useSpring(on, SPRING);

  useEffect(() => {
    const area = ref.current?.parentElement;
    if (!area || still || !window.matchMedia("(pointer: fine)").matches) return;
    const move = (event: PointerEvent) => {
      const box = area.getBoundingClientRect();
      x.set(event.clientX - box.left);
      y.set(event.clientY - box.top);
      on.set(1);
    };
    const leave = () => on.set(0);
    area.addEventListener("pointermove", move, { passive: true });
    area.addEventListener("pointerleave", leave);
    return () => {
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, [on, still, x, y]);

  return (
    <div ref={ref} aria-hidden className="ask-wash hero-wash -z-10">
      <span className="ask-light" />
      <span className="ask-light" />
      <span className="ask-light" />
      <span className="ask-glow" />
      <motion.span className="hero-pointer" style={{ x: sx, y: sy, opacity }} />
    </div>
  );
}
