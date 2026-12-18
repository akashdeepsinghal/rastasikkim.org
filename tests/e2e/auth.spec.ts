import { expect, test } from "@playwright/test";

import {
  signIn,
  signInLinkFor,
  supabaseReady,
  supabaseSkipReason,
  uniqueEmail,
} from "./helpers/auth";

test.describe("sign in", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a magic link signs a new person in and returns them to where they were going", async ({
    page,
  }) => {
    const email = uniqueEmail("signin");
    await signIn(page, email, "/apply/status");

    // Signed in: the sign-in page sends them straight on.
    await page.goto("/sign-in?next=/faq");
    await expect(page).toHaveURL(/\/faq$/);
  });

  test("signing out ends the session", async ({ page }) => {
    await signIn(page, uniqueEmail("signout"), "/apply");
    await page.evaluate(() => fetch("/auth/sign-out", { method: "POST" }));
    await page.goto("/sign-in?next=/faq");
    await expect(page.getByRole("button", { name: "Email me a sign-in link" })).toBeVisible();
  });

  test("a sign-in link works only once", async ({ page, browser }) => {
    const email = uniqueEmail("once");
    await signIn(page, email, "/apply");
    const link = await signInLinkFor(page.request, email);

    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await otherPage.goto(link);
    await expect(otherPage).toHaveURL(/\/sign-in\?error=link/);
    await expect(
      otherPage.getByRole("alert").filter({ hasText: "expired or was already used" }),
    ).toBeVisible();
    await other.close();
  });

  test("an invalid email shows an error tied to the field", async ({ page }) => {
    await page.goto("/sign-in");
    const field = page.getByRole("textbox", { name: "Email address" });
    await field.fill("not-an-email");
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(/Enter an email address/);
  });

  test("a forged next parameter cannot redirect off the site", async ({ page }) => {
    const email = uniqueEmail("redirect");
    await page.goto(`/sign-in?next=${encodeURIComponent("https://evil.example/")}`);
    await page.getByRole("textbox", { name: "Email address" }).fill(email);
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.goto(await signInLinkFor(page.request, email));
    await expect(page).toHaveURL(/\/apply$/);
  });
});
