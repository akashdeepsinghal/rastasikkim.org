"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { m, stagger as staggerFrom, useReducedMotion, type Variants } from "motion/react";

import { duration, ease, pop, rise, staggerStep } from "@/components/motion/tokens";

const tags = {
  div: m.div,
  ol: m.ol,
  ul: m.ul,
  li: m.li,
  dl: m.dl,
  figure: m.figure,
  p: m.p,
  span: m.span,
};

type Tag = keyof typeof tags;

const instant = { duration: 0 };

/**
 * What an element does as it arrives.
 * - rise: fades in while moving up a few pixels (the default).
 * - fade: fades in only.
 * - grow: scales up from nothing, for lines and bars; set the origin with a class
 *   such as origin-left or origin-bottom.
 * - pop: fades in from a smaller size with a light spring, for small dots and marks.
 */
export type Effect = "rise" | "fade" | "grow" | "pop";

const effects: Record<Effect, Variants> = {
  rise: {
    hidden: { opacity: 0, y: rise, transition: instant },
    visible: { opacity: 1, y: 0, transition: { duration: duration.reveal, ease } },
  },
  fade: {
    hidden: { opacity: 0, transition: instant },
    visible: { opacity: 1, transition: { duration: duration.reveal, ease } },
  },
  grow: {
    hidden: { scale: 0, transition: instant },
    visible: { scale: 1, transition: { duration: duration.grow, ease } },
  },
  pop: {
    hidden: { opacity: 0, scale: 0.4, transition: instant },
    visible: { opacity: 1, scale: 1, transition: pop },
  },
};

function withDelay(variants: Variants, delay: number): Variants {
  if (!delay) return variants;
  const visible = variants.visible as { transition?: object };
  return {
    ...variants,
    visible: { ...visible, transition: { ...visible.transition, delay } },
  } as Variants;
}

/** Orchestrates RevealItem children: each starts a beat after the one before. */
function group(interval: number, delay: number): Variants {
  return {
    hidden: {},
    visible: { transition: { delayChildren: staggerFrom(interval, { startDelay: delay }) } },
  };
}

type Phase = "static" | "waiting" | "shown";

/**
 * Hides an element only when it starts below the fold once the page is interactive,
 * then shows it as it scrolls into view. So the server HTML never hides anything,
 * content already in view never flickers, and readers without JavaScript or with
 * reduced motion see everything at once.
 */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("static");

  useEffect(() => {
    const element = ref.current;
    if (reduce || !element || typeof IntersectionObserver === "undefined") return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (first) {
          first = false;
          if (entry.boundingClientRect.top >= window.innerHeight) setPhase("waiting");
          else observer.disconnect();
          return;
        }
        if (entry.isIntersecting) {
          setPhase("shown");
          observer.disconnect();
        }
      },
      // Start a little after the element enters, so the movement is seen, not missed.
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [reduce]);

  return { ref, animate: phase === "waiting" && !reduce ? "hidden" : "visible" };
}

const subscribe = () => () => {};

/** False while the server renders and the page hydrates; true for anything mounted after. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

type PassThrough = Pick<
  React.HTMLAttributes<HTMLElement>,
  "id" | "role" | "aria-hidden" | "aria-label" | "aria-labelledby"
>;

type RevealProps = PassThrough & {
  as?: Tag;
  effect?: Effect;
  /** Seconds to wait before moving. */
  delay?: number;
  /**
   * Animate RevealItem children one after another instead of this element itself.
   * true uses the standard interval; a number sets it in seconds.
   */
  stagger?: boolean | number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
};

/** Splits Reveal props into the element to render, its variants and the rest. */
function split({
  as = "div",
  effect = "rise",
  delay = 0,
  stagger,
  children,
  ...rest
}: RevealProps) {
  const variants = stagger
    ? group(stagger === true ? staggerStep : stagger, delay)
    : withDelay(effects[effect], delay);
  return { Component: tags[as] as typeof m.div, variants, children, rest };
}

/** Content that arrives as it scrolls into view. Server components can use it freely. */
export function Reveal(props: RevealProps) {
  const { Component, variants, children, rest } = split(props);
  const { ref, animate } = useScrollReveal();
  return (
    <Component ref={ref} initial={false} animate={animate} variants={variants} {...rest}>
      {children}
    </Component>
  );
}

/**
 * Like Reveal, but plays once when mounted after the page is interactive, for example
 * after a client-side navigation or a form redirect. On a full page load it stays
 * still, so it never delays the first paint.
 */
export function Entrance(props: RevealProps) {
  const { Component, variants, children, rest } = split(props);
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  return (
    <Component
      initial={hydrated && !reduce ? "hidden" : false}
      animate="visible"
      variants={variants}
      {...rest}
    >
      {children}
    </Component>
  );
}

type RevealItemProps = PassThrough & {
  as?: Tag;
  effect?: Effect;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
};

/** One item inside a staggered Reveal or Entrance. It moves when its parent says so. */
export function RevealItem({ as = "div", effect = "rise", children, ...rest }: RevealItemProps) {
  const Component = tags[as] as typeof m.div;
  return (
    <Component variants={effects[effect]} {...rest}>
      {children}
    </Component>
  );
}
