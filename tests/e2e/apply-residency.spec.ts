import { expect, test } from "@playwright/test";

import { findStep } from "../../lib/forms/engine";
import { residencyForm } from "../../lib/forms/residency";
import { signIn, supabaseReady, uniqueEmail } from "./helpers/auth";
import {
  expectSaved,
  expectStep,
  fillStep,
  fillWholeForm,
  type StepAnswers,
} from "./helpers/forms";
import { latestEmailTo } from "./helpers/mail";

const answers: Record<string, StepAnswers> = {
  founders: {
    fullName: "Asha Rai",
    city: "Bengaluru",
    country: "IN",
    linkedin: "linkedin.com/in/asha-rai",
    background: "Built two products for small hotels.",
    cofounders: [{ name: "Bina Lepcha", email: "bina@rasta.test", role: "CTO", linkedin: "" }],
    whoBuilds: "We both write code.",
  },
  startup: {
    startupName: "Mountain Labs",
    oneLiner: "Booking software for homestays",
    description: "A booking and payments tool for small homestays.",
    sector: "software",
    entity: "no",
  },
  progress: { stage: "prototype", timeOnIt: "Six months, full-time for three." },
  vision: {
    whyProblem: "Hosts lose bookings to missed calls.",
    fiveYears: "Used across the Himalaya.",
  },
  why: {
    whyRey: "Focus, and the homestays we build for are here.",
    wantFromCommunity: ["peers", "mentors"],
    desks: ["technology"],
    contribution: "Teach digital listings to local businesses.",
    interns: "yes",
  },
  logistics: { cohortId: "Local test cohort", weeks: "8", people: "2" },
  final: { heardFrom: "linkedin", consent: true },
};

test.describe("residency application", () => {
  test.skip(!supabaseReady, "needs the local Supabase stack: pnpm db:start && pnpm db:env");

  test("signed-out visitors are asked to sign in first", async ({ page }) => {
    await page.goto("/apply/residency");
    await expect(page.getByRole("heading", { name: "Sign in to start" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in to start" })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Fapply%2Fresidency",
    );
  });

  test("start, autosave, resume and submit", async ({ page }) => {
    const email = uniqueEmail("residency");
    await signIn(page, email, "/apply/residency");

    // Start: the first step, with the account email shown.
    await expectStep(page, "Founders");
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

    // Autosave: answers save without pressing anything.
    await fillStep(page, findStep(residencyForm, "founders")!, answers.founders!);
    await expectSaved(page);

    // Resume: a reload keeps every answer.
    await page.reload();
    await expectStep(page, "Founders");
    await expect(page.getByLabel("Your full name", { exact: true })).toHaveValue("Asha Rai");
    await expect(
      page.getByRole("group", { name: "Co-founder 1" }).getByLabel("Email", { exact: true }),
    ).toHaveValue("bina@rasta.test");

    // Next validates the step before moving on.
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expectStep(page, "Startup");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByLabel("Startup name", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.getByLabel("Startup name", { exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Founders" }).click();

    // Fill the rest and review.
    await fillWholeForm(page, residencyForm, { ...answers, founders: {} });
    await expect(page.getByText("Mountain Labs")).toBeVisible();
    await expect(page.getByText("Other founders, Mentors")).toBeVisible();

    // Submit.
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page).toHaveURL(/\/apply\/residency\/submitted$/);
    await expect(page.getByRole("heading", { level: 1, name: "Application sent" })).toBeVisible();

    // Confirmation email.
    const message = await latestEmailTo(page.request, email, "We have your residency application");
    expect(message.Text).toContain("Hello Asha Rai");

    // Still editable until review starts.
    await page.goto("/apply/residency");
    await expect(page.getByText("You sent this application on")).toBeVisible();
    await page.goto("/apply");
    await expect(page.getByTestId("application-status")).toHaveText("Received");
  });

  test("the server refuses to send an incomplete application", async ({ page }) => {
    await signIn(page, uniqueEmail("incomplete"), "/apply/residency?step=review");
    await expectStep(page, "Review and send");
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "need attention" })).toBeVisible();
    await expectStep(page, "Founders");
    await expect(page.getByLabel("Your full name", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
