import { expect, test } from "@playwright/test";

import { findStep } from "../../lib/forms/engine";
import { localForm } from "../../lib/forms/local";
import { signIn, supabaseReady, supabaseSkipReason, uniqueEmail } from "./helpers/auth";
import { applicationsOpen, createDraftApplication, startAnonymousDraft } from "./helpers/admin";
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

  test("once closed, new visitors see that applications have closed and what happens next", async ({
    page,
  }) => {
    test.skip(applicationsOpen(), "applications are open");
    const onlyClosed = async () => {
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveText("Applications closed");
      const opened = main.getByRole("listitem").filter({ hasText: "Applications opened" });
      await expect(opened).toContainText("14 December 2026");
      const review = main.getByRole("listitem").filter({ hasText: "Reviewing applications" });
      await expect(review).toContainText("Until 6 January 2027");
      if (Date.now() < Date.parse("2027-01-06T00:00:00+05:30")) {
        await expect(review.getByText("Now", { exact: true })).toBeVisible();
      }
      await expect(main.getByText("Selection results announced")).toBeVisible();
      await expect(main.getByRole("heading", { name: "Missed the deadline?" })).toBeVisible();
      await expect(main.getByRole("link", { name: "rastasikkim@gmail.com" })).toHaveAttribute(
        "href",
        "mailto:rastasikkim@gmail.com",
      );
      await expect(main.getByRole("textbox")).toHaveCount(0);
      await expect(main).not.toContainText(/draft|sign in/i);
    };
    await page.goto("/apply");
    await onlyClosed();
    const cookies = await page.context().cookies();
    expect(cookies.some((c) => c.name.includes("auth-token"))).toBe(false);

    // Signing in does not start one either.
    await signIn(page, uniqueEmail("local-late"), "/apply");
    await page.reload(); // the sign-in page stays in the document, hidden, until then
    await onlyClosed();
    await page.goto("/apply/status");
    await expect(page.getByRole("region", { name: "Your applications" })).toContainText(
      "You have not started an application yet. Applications closed.",
    );
    await expect(page.getByRole("link", { name: "Start your application" })).toHaveCount(0);
  });

  test("signed-out visitors start straight away, and looking creates nothing", async ({ page }) => {
    test.skip(!applicationsOpen(), "applications have closed");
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
    await startAnonymousDraft(page.context());
    await page.goto("/apply/local?step=help");
    await expect(page).toHaveURL(/\/apply\?step=help$/);
    await expectStep(page, "What do you need help with?");
  });

  test("signed-in applicants get their sign-in email filled in", async ({ page }) => {
    const { applicant } = await createDraftApplication("signed-in");
    const email = applicant.email;
    await signIn(page, email, "/apply");
    await expectStep(page, "About you");
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
    await expect(page.getByLabel("Your email", { exact: true })).toHaveValue(email);
  });

  test("a new applicant's page opens even when several loads race to start it", async ({
    page,
  }) => {
    test.skip(!applicationsOpen(), "applications have closed");
    // Signing in loads the page twice at once, and so do two tabs. Only one can create
    // the draft; the others must find it rather than fail.
    await signIn(page, uniqueEmail("local-race"), "/rey");
    const loads = await Promise.all(
      Array.from({ length: 6 }, async () => (await page.request.get("/apply")).text()),
    );
    for (const html of loads) expect(html).toContain("Your full name");
  });

  test("without signing in: open a draft, autosave, resume, submit and see the status", async ({
    page,
  }) => {
    const email = uniqueEmail("local");
    await startAnonymousDraft(page.context());
    await page.goto("/apply");
    await expectStep(page, "About you");

    // Autosave, then a reload keeps every answer.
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
      page.getByText("Selection results will be announced on 6 January 2027."),
    ).toBeVisible();
    const message = await latestEmailTo(page.request, email, "We have your RASTA application");
    expect(message.Text).toContain("Hello Pema Bhutia");
    expect(message.Text).toContain("Selection results will be announced on 6 January 2027.");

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

    // One application per person: coming back opens the same one, read-only.
    await page.goto("/apply");
    const main = page.getByRole("main");
    await expect(main.getByText("You sent this application on")).toBeVisible();
    await expect(main.getByText("Kanchen Crafts")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your full name" })).toHaveCount(0);
    await page.goto("/apply/status");
    const list = page.getByRole("region", { name: "Your applications" });
    await expect(list.getByTestId("application-status")).toHaveCount(1);
    await expect(list.getByTestId("application-status")).toHaveText("Received");
  });

  // The blank "About you" bug: a copy of the form with no answers wrote its empty
  // step over a sent application. Answers now lock once sent.
  test("a sent application can't be changed, from another tab or after going back", async ({
    page,
    context,
  }) => {
    const email = uniqueEmail("local-locked");
    await startAnonymousDraft(context);

    // A second tab, opened before the first answer was saved, so it holds no answers.
    const stale = await context.newPage();
    await stale.goto("/apply");
    await expectStep(stale, "About you");

    // Send a whole application from the first tab.
    await page.goto("/apply");
    await fillWholeForm(page, localForm, { ...answers, you: { ...answers.you!, email } });
    await page.getByRole("button", { name: "Send application" }).click();
    await expect(page).toHaveURL(/\/apply\/submitted$/);

    // Back to the blank tab, typing in "About you": it says the application was sent
    // and saves nothing.
    await stale.bringToFront();
    await stale.getByRole("textbox", { name: "Your full name" }).fill("Someone else");
    await expect(stale.getByRole("alert").filter({ hasText: "already been sent" })).toBeVisible();

    // Back from the confirmation page to the form: it says at once that the
    // application was sent, and typing changes nothing.
    await page.bringToFront();
    await page.goBack();
    await expect(page.getByRole("alert").filter({ hasText: "already been sent" })).toBeVisible();
    await page.getByRole("button", { name: "Step 1: About you", exact: true }).click();
    await page.getByRole("textbox", { name: "Your full name" }).fill("Changed after sending");

    // What was sent is unchanged, and opens read-only.
    const check = await context.newPage();
    await check.goto("/apply");
    const main = check.getByRole("main");
    await expect(main.getByText("You sent this application on")).toBeVisible();
    await expect(main.getByText("Pema Bhutia")).toBeVisible();
    await expect(main.getByText(email)).toBeVisible();
    await expect(check.getByRole("textbox", { name: "Your full name" })).toHaveCount(0);
  });

  test("the server refuses to send an incomplete application", async ({ page }) => {
    await startAnonymousDraft(page.context());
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
