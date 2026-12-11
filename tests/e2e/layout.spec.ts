import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const mainLinks = ["Founders from Sikkim", "Founders globally", "Community", "FAQ"];
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoAxeViolations(page: Page) {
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
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Apply", exact: true }),
    ).toBeVisible();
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
    for (const label of [...mainLinks, "Rey village", "About RASTA", "Contact"]) {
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
    await expect(page).toHaveURL(/\/faq$/);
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

  test("footer has the four columns and the organisation line", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    for (const heading of ["Programmes", "Ecosystem", "Organisation", "Legal"]) {
      await expect(footer.getByRole("heading", { name: heading })).toBeVisible();
    }
    await expect(footer.getByRole("link", { name: "Application status" })).toHaveAttribute(
      "href",
      "/apply/status",
    );
    await expect(footer).toContainText("run by Sarvahitey with the District Administration");
  });

  test("home page passes axe (WCAG 2.2 AA rules)", async ({ page }) => {
    await page.goto("/");
    await expectNoAxeViolations(page);
  });
});
