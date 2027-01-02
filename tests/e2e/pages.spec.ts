import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { publicRoutes } from "../../content/routes";
import { settleAnimations } from "./helpers/motion";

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

      await settleAnimations(page);
      const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});

test("home has its sections in order", async ({ page }) => {
  await page.goto("/");
  const headings = await page.locator("main h1, main h2").allTextContents();
  expect(headings).toEqual([
    "Sikkim is a place to build.",
    "By founders, for founders.",
    "One Family, One Entrepreneur.",
    "A team behind your business.",
    "Every business has a different climb.",
    "The right help, when you need it.",
    "The road ahead.",
    "Already in motion.",
    "We've built something here before.",
    "And then there's Rey.",
    "The partners behind RASTA.",
    "Good questions. Straight answers.",
    "Let's build something.",
  ]);
});

test("home offers one programme and sends every Apply button to it", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main).not.toContainText(/founders globally|residency/i);
  await expect(main).not.toContainText("1 January");
  await expect(main.locator("[data-tbc]")).toHaveCount(0);
  const applyLinks = main.getByRole("link", { name: /^Apply/ });
  expect(await applyLinks.count()).toBeGreaterThanOrEqual(2);
  for (const link of await applyLinks.all()) {
    await expect(link).toHaveAttribute("href", "/apply");
  }
  await expect(main.locator('a[href*="residency"]')).toHaveCount(0);
  // Rey is part of the story: no application link in its section.
  await expect(page.locator("#rey").getByRole("link", { name: /apply/i })).toHaveCount(0);
});

test("home hero shows the Government of Sikkim emblem and whose joint initiative RASTA is", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.locator("main section").first();
  const logo = hero.getByRole("img", { name: "Government of Sikkim" });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(hero).toContainText(
    "A joint initiative ofGangtok District Administration and Sarvahitey",
  );
});

test("home partners section shows each partner's logo, District Administration first", async ({
  page,
}) => {
  await page.goto("/");
  const team = page.locator("#partners");
  await expect(team.getByRole("heading", { level: 3 }).first()).toHaveText(
    "District Administration, Gangtok",
  );
  for (const name of ["Sarvahitey", "Government of Sikkim", "Sikkim Inspires", "Nomad Sikkim"]) {
    const logo = team.getByRole("img", { name, exact: true });
    await logo.scrollIntoViewIfNeeded();
    await expect(logo).toBeVisible();
    // Logos load lazily: wait for the file, not just the reserved space.
    await expect
      .poll(() => logo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect(team).toContainText(
    "An NGO creating impact in India's remote communities since 2015.",
  );
  await expect(team.getByRole("heading", { name: "Sikkim Inspires" })).toBeVisible();
  await expect(team.getByRole("link", { name: /Visit Sikkim Inspires/ })).toHaveAttribute(
    "href",
    "https://sikkiminspires.in/",
  );
});

test("residency applications say they are opening soon", async ({ page }) => {
  await page.goto("/apply/residency");
  await expect(
    page.getByRole("heading", { level: 1, name: "Apply for the residency" }),
  ).toBeVisible();
  const main = page.getByRole("main");
  await expect(main).toContainText(
    "Applications for the founders' residency in Rey are opening soon.",
  );
  await expect(main.getByText("Opening soon", { exact: true })).toBeVisible();
  await expect(main).not.toContainText("[TBC");
  await expect(main.getByRole("link", { name: "rastasikkim@gmail.com" })).toHaveAttribute(
    "href",
    "mailto:rastasikkim@gmail.com",
  );
  await expect(main.getByRole("link", { name: /Read about the residency/ })).toHaveAttribute(
    "href",
    "/residency",
  );
});

test("home questions open and show an answer", async ({ page }) => {
  await page.goto("/");
  const question = page.getByRole("button", { name: "Do I need to pay anything?", exact: true });
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("No. No programme fee.")).toBeVisible();
});

test("home growth tracks switch with a click and the arrow keys", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Growth tracks" });
  await expect(tabs.getByRole("tab")).toHaveCount(5);
  await tabs.getByRole("tab", { name: /Operations/ }).click();
  await expect(page.getByRole("tabpanel")).toContainText("suppliers, stock, quality and delivery");
  await page.keyboard.press("ArrowDown");
  await expect(tabs.getByRole("tab", { name: /Finance and compliance/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("home timeline shows the canonical dates and what is next", async ({ page }) => {
  await page.goto("/");
  const timeline = page.locator("#timeline");
  for (const date of [
    "14 December 2026",
    "28 December 2026",
    "6 January 2027",
    "9 January 2027",
    "January to March 2027",
    "March 2027",
  ]) {
    await expect(timeline.getByText(date, { exact: true })).toBeVisible();
  }
  await expect(timeline.getByText(/^Moved from 2 January:/)).toBeVisible();
  await expect(timeline.getByText(/^(Now|Next)$/).first()).toBeVisible();
});

test("/who-should-apply redirects to the residency anchor", async ({ page }) => {
  await page.goto("/who-should-apply");
  await expect(page).toHaveURL(/\/residency#who-should-apply$/);
  await expect(page.getByRole("heading", { name: "Who should apply" })).toBeVisible();
});

test("Rey lists only facilities with a confirmed status, each with its date", async ({ page }) => {
  await page.goto("/rey");
  await expect(page.locator("[data-tbc]")).toHaveCount(0);
  await expect(page.getByText("about 20 km from Gangtok").first()).toBeVisible();
  await expect(page.getByText("Last updated").first()).toBeVisible();
  await expect(page.getByText("Power backup")).toHaveCount(0);
});

test("terms and privacy show when they were last updated", async ({ page }) => {
  for (const path of ["/terms", "/privacy"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByText(/^Last updated \d/)).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("[TBC");
  }
});
