/**
 * One set of motion values, so everything on the site moves the same way. To make the
 * whole site faster or slower, change the numbers here; components use these names.
 * CSS hovers stay at 150ms (CLAUDE.md); the FAQ's open and close live in globals.css.
 */

/** A soft ease-out: quick to start, gentle to settle. */
export const ease = [0.22, 1, 0.36, 1] as const;

/** Seconds. */
export const duration = {
  /** Things leaving: exits and small swaps. */
  quick: 0.2,
  /** Step changes, menus, panels, messages. */
  base: 0.45,
  /** Content arriving as it scrolls into view. */
  reveal: 0.8,
  /** A check mark drawing itself. */
  draw: 0.65,
  /** Lines and bars growing to full length (timeline, staircase). */
  grow: 1.1,
} as const;

/** How far content rises as it fades in, in px. */
export const rise = 16;

/** Seconds between items in a list that arrives one after another. */
export const staggerStep = 0.12;
/** For a few large items (photos, timeline milestones, stair steps): more of a beat. */
export const staggerSlow = 0.18;
/** For many small items (menu links, lines in a panel). */
export const staggerFast = 0.06;

/** Seconds a second column waits after the first, so they read in order. */
export const delayStep = 0.15;

/** Shared-layout highlights (tabs, step pills, nav): settles without overshooting much. */
export const glide = { type: "spring", bounce: 0.15, duration: 0.6 } as const;

/** Small dots and marks arriving: a light bounce. */
export const pop = { type: "spring", bounce: 0.35, duration: 0.7 } as const;

/** Bars filling to a new value (the form's progress bar): no bounce. */
export const fill = { type: "spring", bounce: 0, duration: 0.8 } as const;
