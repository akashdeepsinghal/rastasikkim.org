"use client";

import { DrawnCheck } from "@/components/motion/drawn-check";
import { Entrance, RevealItem } from "@/components/motion/reveal";
import { delayStep, staggerSlow } from "@/components/motion/tokens";

/**
 * "What happens next" after sending. The first step is already done, so it carries a
 * check that draws itself; the rest follow one after another. Arriving here from the
 * form plays the sequence; reloading the page shows it still.
 */
export function NextSteps({ steps }: { steps: readonly string[] }) {
  return (
    <Entrance as="ol" stagger={staggerSlow} delay={delayStep} className="mt-6 space-y-4">
      {steps.map((step, i) => (
        <RevealItem as="li" key={step} className="flex gap-4">
          {i === 0 ? (
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-teal bg-teal text-paper"
            >
              <DrawnCheck delay={delayStep * 3} />
            </span>
          ) : (
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink font-serif"
            >
              {i + 1}
            </span>
          )}
          <span className="pt-1">{step}</span>
        </RevealItem>
      ))}
    </Entrance>
  );
}
