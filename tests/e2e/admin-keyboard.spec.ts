import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  assignReviewer,
  codeField,
  createPerson,
  createReview,
  createSentApplication,
  emailField,
  signInCodeFor,
} from "./helpers/admin";
import { supabaseReady, supabaseSkipReason } from "./helpers/auth";

/*
 * The review team's main paths with a keyboard only: Tab to move, Enter or Space to
 * act, typing to fill. Locators only check where focus is; nothing is clicked.
 * Every stop must show the focus ring.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

async function tabTo(page: Page, target: Locator, max = 120) {
  await expect(target).toBeVisible();
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) {
      const ring = await target.evaluate((el) => {
        const style = getComputedStyle(el);
        return el.matches(":focus-visible") && style.outlineStyle !== "none";
      });
      expect(ring, "focus is visible").toBe(true);
      return;
    }
  }
  throw new Error(`Tab never reached ${target}`);
}

async function signInByKeyboard(page: Page, email: string) {
  await tabTo(page, emailField(page));
  await page.keyboard.type(email);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const code = await signInCodeFor(page.request, email);
  await expect(codeField(page)).toBeFocused();
  await page.keyboard.type(code);
  await page.keyboard.press("Enter");
}

test.describe("with a keyboard only", () => {
  test.skip(!supabaseReady, supabaseSkipReason);
  test.skip(({ isMobile }) => isMobile, "Keyboard paths are checked on desktop.");

  test("a reviewer signs in, scores, submits and moves to the next application", async ({
    page,
  }) => {
    const n = unique();
    const first = await createSentApplication("kb-1", {
      business: { businessName: `Keys One ${n}` },
    });
    const second = await createSentApplication("kb-2", {
      business: { businessName: `Keys Two ${n}` },
    });
    const reviewer = await createPerson("reviewer-keys", ["reviewer"]);
    await assignReviewer(first.id, reviewer.id);
    await assignReviewer(second.id, reviewer.id);

    await page.goto("/admin");
    await signInByKeyboard(page, reviewer.email);

    // No match, then back to the queue.
    const search = page.getByRole("searchbox").or(page.getByRole("textbox", { name: /Search/ }));
    await tabTo(page, search.first());
    await page.keyboard.type(`nothing like this ${n}`);
    await expect(page.getByRole("main").getByText("No applications match")).toBeVisible();

    await tabTo(page, page.getByRole("link", { name: "Review 2 applications" }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: `Keys One ${n}` })).toBeVisible();

    const panel = page.getByRole("region", { name: "Your review" });
    for (const [group, name] of [
      ["Founder", "3: Clear effort, with specifics"],
      ["Business", "3: Clear offer with real buyers"],
      ["Fit", "4: Specific goal, at exactly the right time"],
      ["What should happen next", "Accept"],
    ] as const) {
      const button = panel.getByRole("group", { name: group }).getByRole("button", { name });
      await tabTo(page, button);
      await page.keyboard.press("Space");
      await expect(button).toHaveAttribute("aria-pressed", "true");
    }
    await tabTo(page, panel.getByRole("textbox", { name: "Why?" }));
    await page.keyboard.type("Real buyers, clear next step.");
    await tabTo(page, panel.getByRole("button", { name: "Submit review" }));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("region", { name: "Team reviews" })).toContainText(
      "Real buyers, clear next step.",
    );

    await tabTo(page, page.getByRole("link", { name: "Next application" }).first());
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: `Keys Two ${n}` })).toBeVisible();
  });

  test("a lead decides, undoes, and opens and closes Release results", async ({ page }) => {
    const n = unique();
    const app = await createSentApplication("kb-decide", {
      business: { businessName: `Keys Decide ${n}` },
    });
    const reviewer = await createPerson("reviewer-keys-2", ["reviewer"]);
    await createReview(app.id, reviewer.id, [3, 3, 3]);
    const lead = await createPerson("lead-keys", ["lead"]);

    await page.goto(`/admin/applications/${app.id}`);
    await signInByKeyboard(page, lead.email);
    await expect(page.getByRole("heading", { level: 1, name: `Keys Decide ${n}` })).toBeVisible();

    const decision = page.getByRole("region", { name: "Decision" });
    await tabTo(page, decision.getByRole("button", { name: "Waitlist" }));
    await page.keyboard.press("Enter");
    const confirm = page.getByRole("alertdialog");
    await tabTo(page, confirm.getByRole("button", { name: "Waitlist" }));
    await page.keyboard.press("Enter");
    await tabTo(page, page.getByRole("button", { name: "Undo decision" }));
    await page.keyboard.press("Enter");
    await expect(decision.getByRole("button", { name: "Accept" })).toBeVisible();

    await page.goto("/admin");
    await tabTo(page, page.getByRole("button", { name: "Release results" }));
    await page.keyboard.press("Enter");
    const release = page.getByRole("region", { name: /decision$/ });
    await expect(release.getByRole("button", { name: "Email all founders" })).toBeDisabled();
    await tabTo(page, release.getByRole("button", { name: "Close" }));
    await page.keyboard.press("Enter");
    await expect(release).toBeHidden();
  });
});
