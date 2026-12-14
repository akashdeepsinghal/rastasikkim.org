import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { settleAnimations } from "./helpers/motion";

const mainLinks = ["The Programme", "Growth Tracks", "Our Story", "Rey Village", "Partners", "FAQ"];
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoAxeViolations(page: Page) {
  await settleAnimations(page);
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test.describe("site shell", () => {
  test("desktop header shows the main nav and Apply", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop layout only");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const label of mainLinks) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
    const apply = page.getByRole("banner").getByRole("link", { name: "Apply", exact: true });
    await expect(apply).toBeVisible();
    await expect(apply).toHaveAttribute("href", "/apply");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
  });

  test("mobile header keeps Apply visible and opens a full menu", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile layout only");
    await page.goto("/");
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Apply", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    for (const label of [...mainLinks, "Programme details", "Application status", "Contact"]) {
      await expect(menu.getByRole("link", { name: label })).toBeVisible();
    }
    await expect(menu.getByRole("link", { name: "Apply", exact: true })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  test("mobile menu closes after following a link", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile layout only");
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/\/#faq$/);
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  });

  test("skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });

  test("footer has the name, tagline, place and link columns", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("Reach. Advise. Support. Train. Accelerate.");
    await expect(footer).toContainText("Gangtok, Sikkim, India.");
    await expect(footer.getByRole("link", { name: "Apply", exact: true })).toHaveAttribute(
      "href",
      "/apply",
    );
    await expect(footer.getByRole("link", { name: /residency|globally/i })).toHaveCount(0);
    for (const heading of ["RASTA", "Apply", "Elsewhere", "Legal"]) {
      await expect(footer.getByRole("heading", { name: heading })).toBeVisible();
    }
    await expect(footer.getByRole("link", { name: "Application status" })).toHaveAttribute(
      "href",
      "/apply/status",
    );
    const social = footer.getByRole("list", { name: "RASTA on social media" });
    await expect(social.getByRole("link", { name: /^RASTA on LinkedIn/ })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/company/rasta-sikkim",
    );
    await expect(social.getByRole("link", { name: /^RASTA on Instagram/ })).toHaveAttribute(
      "href",
      "https://www.instagram.com/rasta.sikkim/",
    );
  });

  test("home page passes axe (WCAG 2.2 AA rules)", async ({ page }) => {
    await page.goto("/");
    await expectNoAxeViolations(page);
  });
});
