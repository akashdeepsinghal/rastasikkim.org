import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { publicRoutes } from "../../content/routes";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("every public route", () => {
  for (const route of publicRoutes) {
    test(`${route.path} has one h1, metadata, the right band and no axe violations`, async ({
      page,
    }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);

      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/RASTA/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^.{20,}$/);

      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(new URL(canonical ?? "").pathname).toBe(route.path);

      if (!route.indexable) {
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      }

      const band = page.locator('[data-surface="dark"]');
      await expect(band).toHaveCount(route.applyBand ? 1 : 0);

      const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});

test("home has the ten sections in order", async ({ page }) => {
  await page.goto("/");
  const headings = await page.locator("main h1, main h2").allTextContents();
  expect(headings).toEqual([
    "Sikkim is a place to build.",
    "Find your path.",
    "Grow your business, with a team behind you.",
    expect.stringMatching(/^Build your company from /),
    "Host the world, from your home.",
    "Everyone builds something.",
    "We have done this before.",
    "Already in motion.",
    "Questions people ask.",
    "Build here.",
  ]);
});

test("home questions open and show an answer", async ({ page }) => {
  await page.goto("/");
  const question = page.getByRole("button", { name: "What does it cost?", exact: true });
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("To be announced.").first()).toBeVisible();
});

test("/who-should-apply redirects to the residency anchor", async ({ page }) => {
  await page.goto("/who-should-apply");
  await expect(page).toHaveURL(/\/residency#who-should-apply$/);
  await expect(page.getByRole("heading", { name: "Who should apply" })).toBeVisible();
});

test("unconfirmed facts show as TBC markers, confirmed ones as text", async ({ page }) => {
  await page.goto("/rey");
  await expect(page.locator("[data-tbc]").first()).toBeVisible();
  await expect(page.getByText("about 20 km from Gangtok").first()).toBeVisible();
  await expect(page.getByText("Last updated").first()).toBeVisible();
});
