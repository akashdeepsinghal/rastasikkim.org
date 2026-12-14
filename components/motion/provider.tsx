"use client";

import { LazyMotion, MotionConfig } from "motion/react";

import { duration, ease } from "@/components/motion/tokens";

const loadFeatures = () => import("@/components/motion/features").then((mod) => mod.default);

/**
 * Motion for the whole site. The animation code loads after the page is interactive
 * (LazyMotion, so it never delays the first paint), and readers who ask for reduced
 * motion get no movement: Motion drops transforms and layout animations for them.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ duration: duration.base, ease }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
