import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import {
  accessToken,
  chooseFilter,
  createAiScore,
  createPerson,
  createReview,
  createSentApplication,
  restAs,
  signInToAdmin,
} from "./helpers/admin";
import { supabaseReady, supabaseSkipReason } from "./helpers/auth";

/*
 * The AI Score: leads only, on every sent application. The database
 * decides (supabase/tests/database/admin_ai_scores.test.sql); this checks the pages.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
const commitment = { hours: "yes", sessions: "yes", consent: true };

function entry(page: Page, business: string) {
  return page
    .getByRole("row", { name: new RegExp(business) })
    .or(page.getByRole("listitem").filter({ hasText: business }))
    .first();
}

const search = (page: Page, text: string) =>
  page.getByRole("searchbox", { name: "Search applications" }).fill(text);

const panel = (page: Page) =>
  page.getByRole("main").getByRole("region", { name: "AI Score", exact: true });

async function sentWith(n: string, name: string, stage: string) {
  return createSentApplication(`ai-${name}`, {
    business: { businessName: `${name} ${n}`, stage, started: "1-3" },
    commitment,
  });
}

test.describe("AI Score", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a lead sorts and filters by it, and reads the reasons", async ({ page }) => {
    const n = unique();
    const weak = await sentWith(n, "Weak", "early");
    const strong = await sentWith(n, "Strong", "growing");
    await sentWith(n, "Unscored", "growing");
    await createAiScore(weak.id, 1, { why: "Little detail." });
    await createAiScore(strong.id, 3, {
      why: "Named buyers and steady orders.",
      ask: "Sales last month?",
      verify: "Food licence",
    });
    const lead = await createPerson("lead-ai", ["lead"]);
    await page.goto("/admin");
    await signInToAdmin(page, lead.email);

    await search(page, n);
    await expect(entry(page, `Strong ${n}`)).toContainText("80.0");
    await expect(entry(page, `Strong ${n}`)).toContainText(/call first/i);
    await expect(entry(page, `Weak ${n}`)).toContainText("31.0");
    await expect(entry(page, `Weak ${n}`)).toContainText(/message first/i);

    // The list opens with the highest AI Score first.
    await expect(page.getByRole("combobox", { name: "Sort" })).toHaveValue("ai");
    await expect(page.getByRole("link", { name: new RegExp(n) })).toContainText([
      `Strong ${n}`,
      `Weak ${n}`,
      `Unscored ${n}`,
    ]);

    await chooseFilter(page, "AI Score route", "Message first");
    await expect(entry(page, `Weak ${n}`)).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(`Strong ${n}`) })).toHaveCount(0);
    await page.getByRole("button", { name: "Clear filters" }).click();

    await page.goto(`/admin/applications/${strong.id}`);
    const box = panel(page);
    await expect(box).toContainText("80.0 out of 100");
    await expect(box).toContainText("Call first.");
    await expect(box).toContainText("Named buyers and steady orders.");
    await expect(box).toContainText("Sales last month?");
    await expect(box).toContainText("Food licence");
    await expect(box).not.toContainText("may be out of date");
    await box.getByText("How the points add up").click();
    await expect(box.getByRole("row", { name: /Programme fit/ })).toContainText("15 of 20");
    const { violations } = await new AxeBuilder({ page }).include("#main, main").analyze();
    expect(violations).toEqual([]);
  });

  test("the column heading sorts highest first, then lowest first", async ({ page }, info) => {
    test.skip(info.project.name === "mobile", "Phones show cards, and sort with the dropdown.");
    const n = unique();
    const weak = await sentWith(n, "Weak", "early");
    const strong = await sentWith(n, "Strong", "growing");
    await sentWith(n, "Unscored", "growing");
    await createAiScore(weak.id, 1, { why: "Little detail." });
    await createAiScore(strong.id, 3, { why: "Named buyers." });
    const lead = await createPerson("lead-ai-heading", ["lead"]);
    await page.goto("/admin?tab=all");
    await signInToAdmin(page, lead.email);
    await search(page, n);

    const heading = page.getByRole("columnheader", { name: "AI Score" });
    const button = heading.getByRole("button", { name: "AI Score" });
    const links = page.getByRole("link", { name: new RegExp(n) });
    const sort = page.getByRole("combobox", { name: "Sort" });
    await sort.selectOption("old");
    await expect(heading).not.toHaveAttribute("aria-sort");
    // Not the default for leads, so the link keeps it.
    await expect(page).toHaveURL(/sort=old/);
    await button.click();
    await expect(heading).toHaveAttribute("aria-sort", "descending");
    await expect(links).toContainText([`Strong ${n}`, `Weak ${n}`, `Unscored ${n}`]);
    // By keyboard too, and the dropdown agrees.
    await button.press("Enter");
    await expect(heading).toHaveAttribute("aria-sort", "ascending");
    await expect(links).toContainText([`Weak ${n}`, `Strong ${n}`, `Unscored ${n}`]);
    await expect(sort).toHaveValue("ai-low");
    await page.reload();
    await expect(links).toContainText([`Weak ${n}`, `Strong ${n}`, `Unscored ${n}`]);
    const { violations } = await new AxeBuilder({ page }).include("main").analyze();
    expect(violations).toEqual([]);
  });

  test("says when the answers changed after the AI read them", async ({ page }) => {
    const n = unique();
    const app = await sentWith(n, "Edited", "selling");
    await createAiScore(app.id, 2, {
      why: "Sells weekly.",
      answersVersion: "2026-12-01T00:00:00Z",
    });
    const lead = await createPerson("lead-ai-old", ["lead"]);
    await page.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(page, lead.email);
    await expect(panel(page)).toContainText("may be out of date");
  });

  test("a lead sees it, and a teammate's review, without reviewing first", async ({ page }) => {
    const n = unique();
    const app = await sentWith(n, "Mine", "growing");
    await createAiScore(app.id, 3, { why: `Reason ${n}` });
    const teammate = await createPerson("teammate-ai", ["reviewer"]);
    await createReview(app.id, teammate.id, [1, 1, 1], `Teammate note ${n}`);
    const lead = await createPerson("lead-ai-reviewing", ["lead"]);

    await page.goto("/admin");
    await signInToAdmin(page, lead.email);
    await search(page, n);
    await expect(entry(page, `Mine ${n}`)).toContainText("80.0");
    await expect(entry(page, `Mine ${n}`)).toContainText("1 review");

    await page.goto(`/admin/applications/${app.id}`);
    await expect(panel(page)).toContainText(`Reason ${n}`);
    await expect(page.getByRole("region", { name: "Team reviews" })).toContainText(
      `Teammate note ${n}`,
    );
  });

  test("a reviewer never gets it, on the pages or from the database", async ({ page }) => {
    const n = unique();
    const app = await sentWith(n, "Closed", "growing");
    await createAiScore(app.id, 3, { why: `Secret reason ${n}` });
    const reviewer = await createPerson("reviewer-ai", ["reviewer"]);
    await createReview(app.id, reviewer.id, [3, 3, 3]);

    // A lead's link, with the AI filter and sort in it.
    await page.goto("/admin?tab=all&route=idea&sort=ai");
    await signInToAdmin(page, reviewer.email);
    await search(page, n);
    await expect(entry(page, `Closed ${n}`)).toBeVisible();
    await expect(page.getByRole("button", { name: /^AI Score route/ })).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Sort" })).toHaveValue("old");
    await expect(page.getByRole("main")).not.toContainText("AI Score");

    await page.goto(`/admin/applications/${app.id}`);
    await expect(page.getByRole("heading", { level: 1, name: `Closed ${n}` })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("AI Score");
    expect(await page.content()).not.toContain(`Secret reason ${n}`);

    const token = await accessToken(page.context());
    const direct = await restAs(page.request, token, "application_ai_scores?select=*");
    expect(await direct.json()).toEqual([]);
  });
});
