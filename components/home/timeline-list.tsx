"use client";

import { useSyncExternalStore } from "react";

import { Reveal, RevealItem } from "@/components/motion/reveal";
import { staggerSlow } from "@/components/motion/tokens";
import { cn } from "@/lib/utils";

export type TimelineItem = {
  label: string;
  when: string;
  detail?: string;
  /** ISO dates; null while the date is unconfirmed. */
  start: string | null;
  end: string | null;
};

type State = "done" | "now" | "next" | "later";

const todayInIndia = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const noop = () => () => {};

/** Today's date in India as YYYY-MM-DD, or null while server rendering and hydrating. */
function useToday(): string | null {
  return useSyncExternalStore(
    noop,
    () => todayInIndia.format(new Date()),
    () => null,
  );
}

function states(items: readonly TimelineItem[], today: string | null): State[] {
  if (!today) return items.map(() => "later");
  const result: State[] = items.map((item) => {
    if (!item.start || !item.end) return "later";
    if (item.end < today) return "done";
    if (item.start <= today) return "now";
    return "later";
  });
  // Mark the first upcoming milestone, so "what happens next" is clear at a glance.
  const next = result.indexOf("later");
  if (next >= 0 && items[next]?.start) result[next] = "next";
  return result;
}

const badge: Partial<Record<State, string>> = { now: "Now", next: "Next" };

/**
 * Horizontal on wide screens, vertical on phones. Marks done, current and next milestones.
 * As it scrolls into view the timeline draws itself: each milestone arrives in turn,
 * its marker pops in and the line runs on towards the next.
 */
export function TimelineList({ items }: { items: readonly TimelineItem[] }) {
  const today = useToday();
  const marks = states(items, today);
  // Seven steps still fit one row on wide screens, a little closer together.
  const seven = items.length > 6;
  return (
    <Reveal
      as="ol"
      stagger={staggerSlow}
      className={cn(
        "relative grid gap-0",
        seven ? "lg:grid-cols-7 lg:gap-4" : "lg:grid-cols-6 lg:gap-6",
      )}
    >
      {items.map((item, i) => {
        const state = marks[i]!;
        return (
          <RevealItem
            as="li"
            key={item.label}
            className="relative flex gap-5 pb-8 last:pb-0 lg:flex-col lg:gap-0 lg:pb-0"
          >
            {/* The connecting line: down the left on phones, along the top on wide screens.
                Growing from the top-left corner draws it the right way in both layouts. */}
            <RevealItem
              as="span"
              effect="grow"
              aria-hidden
              className={cn(
                "absolute top-3 left-[9px] h-full w-px origin-top-left bg-line lg:top-[9px] lg:left-0 lg:h-px",
                seven ? "lg:w-[calc(100%+1rem)]" : "lg:w-[calc(100%+1.5rem)]",
                i === items.length - 1 && "hidden lg:block lg:w-full",
              )}
            />
            <RevealItem
              as="span"
              effect="pop"
              aria-hidden
              className={cn(
                "relative z-10 mt-1 size-[19px] shrink-0 rounded-full border-2 lg:mt-0",
                state === "done" && "border-ink-soft bg-ink-soft",
                state === "now" && "border-wine bg-wine",
                state === "next" && "border-teal bg-paper ring-4 ring-teal/20",
                state === "later" && "border-ink bg-paper",
              )}
            />
            <div className="lg:mt-5">
              <p
                className={cn(
                  "text-small font-semibold tracking-wide uppercase",
                  state === "done" ? "text-ink-soft" : "text-teal",
                )}
              >
                {item.when}
              </p>
              <p
                className={cn(
                  "mt-1 font-serif text-h4",
                  state === "done" ? "text-ink-soft" : "text-ink",
                )}
              >
                {item.label}
                {state === "done" ? <span className="sr-only"> (done)</span> : null}
              </p>
              {badge[state] ? (
                <span
                  className={cn(
                    "mt-2 inline-flex rounded-full px-2.5 py-0.5 text-small font-medium",
                    state === "now" ? "bg-wine text-paper" : "border border-teal text-teal",
                  )}
                >
                  {badge[state]}
                </span>
              ) : null}
              {item.detail ? <p className="mt-2 text-small text-ink-soft">{item.detail}</p> : null}
            </div>
          </RevealItem>
        );
      })}
    </Reveal>
  );
}
