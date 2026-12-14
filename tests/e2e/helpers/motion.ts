import type { Page } from "@playwright/test";

/**
 * Waits for finite animations (fades, slides, menu staggers) to finish, so checks such
 * as axe's colour contrast measure text at full strength, not halfway through a fade.
 * Endless ones, like a loading spinner, are ignored.
 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getComputedTiming().iterations === Infinity,
      ),
  );
}
