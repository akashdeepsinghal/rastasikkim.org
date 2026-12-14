"use client";

import { m } from "motion/react";

import { useHydrated } from "@/components/motion/reveal";
import { duration, ease } from "@/components/motion/tokens";
import { cn } from "@/lib/utils";

/**
 * A check mark that draws itself, left to right, when it appears after the page is
 * interactive. In server HTML and on a full page load it is simply there. Decorative:
 * the text beside it carries the meaning.
 */
export function DrawnCheck({ className, delay = 0 }: { className?: string; delay?: number }) {
  const hydrated = useHydrated();
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0", className)}
    >
      <m.path
        d="M4 12.5l5 5L20 6.5"
        initial={hydrated ? { pathLength: 0 } : false}
        animate={{ pathLength: 1 }}
        transition={{ duration: duration.draw, ease, delay }}
      />
    </svg>
  );
}
