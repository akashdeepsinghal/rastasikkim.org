import { expect, test } from "@playwright/test";

import { findStep } from "../../lib/forms/engine";
import { localForm } from "../../lib/forms/local";
import { signIn, supabaseReady, supabaseSkipReason, uniqueEmail } from "./helpers/auth";
import {
  expectSaved,
  expectStep,
  fillStep,
  fillWholeForm,
  type StepAnswers,
} from "./helpers/forms";
import { latestEmailTo } from "./helpers/mail";

const answers: Record<string, StepAnswers> = {
  you: {
    fullName: "Pema Bhutia",
    phone: "+91 98765 43210",
    location: "Gangtok, Gangtok district",
  },
  business: {
    businessName: "Kanchen Crafts",
    building: "Handwoven bags, sold to visitors and online.",
    started: "1-3",
    teamSize: "2-5",
    stage: "selling",
  },
  help: {
    areas: ["market-and-sales", "finance-and-compliance"],
    challenge: "Sales drop sharply outside the tourist season.",
    goal: "Steady online sales all year.",
    whyRasta: "We want people around us who have done this before.",
  },
  commitment: { hours: "yes", sessions: "yes", consent: true },
};

test.describe("application for founders in Sikkim", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("signed-out visitors start straight away, and looking creates nothing", async ({
    page,
  }) => {
    await page.goto("/apply");
    await expectStep(page, "About you");
    await expect(page.getByText("No sign-in needed.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in", exact: true })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Fapply%3Fstep%3Dyou",
    );
    // Nothing is saved (and no session started) until they type.
    await page.waitForTimeout(1500);
    await expect(page.locator("[data-save-status]")).toHaveAttribute("data-save-status", "idle");
    const cookies = await page.context().cookies();
    expect(cookies.some((c) => c.name.includes("auth-token"))).toBe(false);
  });

  test("old /apply/local links land on the form at /apply, keeping the step", async ({ page }) => {
    await page.goto("/apply/local?step=help");
    await expect(page).toHaveURL(/\/apply\?step=help$/);
    await expectStep(page, "What do you need help with?");
  });

  test("signed-in applicants get their sign-in email filled in", async ({ page }) => {
    const email = uniqueEmail("local-signed-in");
    await signIn(page, email, "/apply");
    await expectStep(page, "About you");
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
    await expect(page.getByLabel("Your email", { exact: true })).toHaveValue(email);
  });

  test("without signing in: start, autosave, resume, submit and see the status", async ({
    page,
  }) => {
    const email = uniqueEmail("local");
    await page.goto("/apply");
    await expectStep(page, "About you");

    // Autosave (the first save starts the application), then a reload keeps every answer.
    await fillStep(page, findStep(localForm, "you")!, { ...answers.you!, email });
    await expectSaved(page);
    await page.reload();
    await expectStep(page, "About you");
    await expect(page.getByLabel("Your full name", { exact: true })).toHaveValue("Pema Bhutia");
    await expect(page.getByLabel("Your email", { exact: true })).toHaveValue(email);

    // Next checks the step before moving on.
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expectStep(page, "About your business");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    const businessName = page.getByLabel("What is your business or startup called?", {
      exact: true,
    });
    await expect(businessName).toHaveAttribute("aria-invalid", "true");
    await expect(businessName).toBeFocused();
    await page.getByRole("button", { name: "Step 1: About you", exact: true }).click();

    // The rest, then review.
    await fillWholeForm(page, localForm, { ...answers, you: {} });
    await expect(page.getByText("Kanchen Crafts")).toBeVisible();
    await expect(page.getByText("Market and sales, Finance and compliance")).toBeVisible();

    // Submit: stored, confirmed on screen and by email.
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page).toHaveURL(/\/apply\/submitted$/);
    await expect(page.getByRole("heading", { level: 1, name: "Application sent" })).toBeVisible();
    await expect(
      page.getByText("Selection results will be announced on 2 January 2027."),
    ).toBeVisible();
    const message = await latestEmailTo(page.request, email, "We have your RASTA application");
    expect(message.Text).toContain("Hello Pema Bhutia");
    expect(message.Text).toContain("Selection results will be announced on 2 January 2027.");

    // The team hears about it too, with every answer, and can reply to the applicant.
    const alert = await latestEmailTo(
      page.request,
      "rastasikkim@gmail.com",
      "New RASTA application: Pema Bhutia, Kanchen Crafts",
      email,
    );
    expect(alert.Text).toContain("Sales drop sharply outside the tourist season.");
    expect(alert.Text).toContain("Market and sales, Finance and compliance");
    expect(alert.ReplyTo?.[0]?.Address).toBe(email);

    // One application per person: coming back opens the same one, not a new draft.
    await page.goto("/apply");
    await expect(page.getByText("You sent this application on")).toBeVisible();
    await page.goto("/apply/status");
    await expect(page.getByTestId("application-status")).toHaveCount(1);
    await expect(page.getByTestId("application-status")).toHaveText("Received");
  });

  test("the server refuses to send an incomplete application", async ({ page }) => {
    await page.goto("/apply?step=review");
    await expectStep(page, "Review and send");
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "need attention" })).toBeVisible();
    await expectStep(page, "About you");
    await expect(page.getByLabel("Your full name", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
