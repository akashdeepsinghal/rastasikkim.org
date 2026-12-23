import { expect, test } from "@playwright/test";

import {
  applicantStatus,
  createPerson,
  createSentApplication,
  decideTheRest,
  emailsTo,
  latestEmailTo,
  resultEmail,
  setDecision,
  repairRefusedResultEmails,
  resultsOpen,
  setResultEmailAddress,
  signInToAdmin,
  teamInbox,
  uniquePhone,
} from "./helpers/admin";
import { supabaseReady, supabaseSkipReason } from "./helpers/auth";

/*
 * Releasing results (docs/admin-handoff.md, "Decisions and results"). Runs in its
 * own Playwright project, after the others: a release covers every application in
 * a programme. Email goes to the local mail catcher, never a real inbox.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

test.describe("releasing results", () => {
  test.skip(!supabaseReady, supabaseSkipReason);
  // The Release results button was taken off /admin, so there is no screen to test.
  // The server side stays covered by tests/unit/admin-release.test.ts.
  test.fixme(true, "Release results has no button in /admin at the moment.");

  test("release is blocked while anything is undecided, and only leads see it", async ({
    page,
    browser,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const lead = await createPerson("lead-blocked", ["lead"]);
    // The sample data always has applications In review.
    await createSentApplication("undecided");
    await page.goto("/admin");
    await signInToAdmin(page, lead.email);

    await page.getByRole("button", { name: "Release results" }).click();
    const panel = page.getByRole("region", { name: /still needs? a decision$/ });
    await expect(panel).toContainText(
      "Once every application is decided, this emails every founder together",
    );
    await expect(panel.getByRole("button", { name: "Email all founders" })).toBeDisabled();
    await panel.getByRole("button", { name: "Close" }).click();
    await expect(panel).toBeHidden();

    const reviewerContext = await browser.newContext();
    const reviewerPage = await reviewerContext.newPage();
    const reviewer = await createPerson("reviewer-release", ["reviewer"]);
    await reviewerPage.goto("/admin");
    await signInToAdmin(reviewerPage, reviewer.email);
    await expect(
      reviewerPage.getByRole("heading", { level: 1, name: "Applications" }),
    ).toBeVisible();
    await expect(
      reviewerPage.getByRole("button", { name: /Release results|Results released/ }),
    ).toHaveCount(0);
    await reviewerContext.close();
  });

  test("a lead releases results: each founder gets one email, and retrying sends no duplicates", async ({
    page,
  }) => {
    test.skip(
      !resultsOpen(),
      "Release opens on the results date: run with ALLOW_EARLY_RESULTS=true (server and tests) to test it sooner.",
    );
    const n = unique();
    const residency = { type: "residency" as const };
    const accepted = await createSentApplication(
      "rel-accepted",
      { business: { businessName: `Accepted ${n}` } },
      residency,
    );
    const waitlisted = await createSentApplication(
      "rel-waitlist",
      { business: { businessName: `Waitlisted ${n}` } },
      residency,
    );
    // An address the mail server refuses: this founder's email fails the first time.
    const failing = await createSentApplication(
      "rel-failing",
      {
        you: {
          fullName: `Failing ${n}`,
          email: "not-an-email",
          phone: uniquePhone(),
          location: "Gangtok",
        },
        business: { businessName: `Declined ${n}` },
      },
      residency,
    );
    const duplicate = await createSentApplication(
      "rel-duplicate",
      { business: { businessName: `Duplicate ${n}` } },
      residency,
    );
    await setDecision(accepted.id, "accepted");
    await setDecision(waitlisted.id, "waitlisted");
    await setDecision(failing.id, "declined");
    await setDecision(duplicate.id, "duplicate", accepted.id);
    await decideTheRest("residency");
    const lead = await createPerson("lead-release", ["lead"], `Lead ${n}`);

    await page.goto("/admin?programme=residency");
    await signInToAdmin(page, lead.email);
    await page.getByRole("button", { name: "Release results" }).click();
    const ready = page.getByRole("region", { name: "Every application has a decision" });
    // Counts include applications other tests left decided; ours adds one duplicate.
    await expect(ready).toContainText(/duplicates? gets? no email, so each founder hears once\./);
    await ready.getByRole("button", { name: "Email all founders" }).click();

    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toContainText("This cannot be undone: every decision locks.");
    await confirm.getByRole("button", { name: /^Email \d+ founders?$/ }).click();

    const released = page.getByRole("region", { name: /^Results released / });
    await expect(released.getByRole("status")).toContainText(
      /emails? (has|have) not gone out yet: use Send the rest to try again\./,
    );
    await expect(released).toContainText(/\d+ emails? did not send\./);

    // One email each; none for the duplicate; the failed one is recorded.
    expect(await emailsTo(page.request, accepted.applicant.email)).toBe(1);
    expect(await emailsTo(page.request, waitlisted.applicant.email)).toBe(1);
    expect(await emailsTo(page.request, duplicate.applicant.email)).toBe(0);
    expect(await latestEmailTo(page.request, accepted.applicant.email)).toMatchObject({
      subject: "Your RASTA application: you have a place",
      replyTo: [teamInbox],
    });
    expect(await resultEmail(duplicate.id)).toBeNull();
    expect(await resultEmail(failing.id)).toMatchObject({ state: "failed" });

    // Founders' status pages now read "Decision made"; the duplicate shares the kept outcome.
    expect(await applicantStatus(accepted.id)).toBe("accepted");
    expect(await applicantStatus(waitlisted.id)).toBe("waitlisted");
    expect(await applicantStatus(failing.id)).toBe("declined");
    expect(await applicantStatus(duplicate.id)).toBe("accepted");

    // The address is fixed; Send the rest sends that one email and nothing else.
    await setResultEmailAddress(failing.id, failing.applicant.email);
    await repairRefusedResultEmails(failing.id);
    await released.getByRole("button", { name: "Send the rest" }).click();
    await expect(released.getByRole("status")).toHaveText(/^Sent \d+ result emails?\.$/);
    expect(await resultEmail(failing.id)).toMatchObject({ state: "sent" });
    await expect(released.getByRole("button", { name: "Send the rest" })).toHaveCount(0);
    expect(await emailsTo(page.request, failing.applicant.email)).toBe(1);
    expect(await emailsTo(page.request, accepted.applicant.email)).toBe(1);
    expect(await emailsTo(page.request, waitlisted.applicant.email)).toBe(1);

    // After a reload: released, nothing left to send, decisions final, all in the history.
    await page.reload();
    await page.getByRole("button", { name: "Results released" }).click();
    await expect(page.getByRole("region", { name: /^Results released / })).toContainText(
      `Lead ${n} released them.`,
    );
    await expect(page.getByRole("button", { name: "Send the rest" })).toHaveCount(0);

    await page.goto(`/admin/applications/${accepted.id}`);
    await expect(
      page.getByText("Results have been released, so this decision is final."),
    ).toBeVisible();
    const history = page.getByRole("region", { name: "History" });
    await expect(history).toContainText(`Lead ${n} released the results: Accepted`);
    await expect(history).toContainText("The result email was sent");
    expect(await emailsTo(page.request, accepted.applicant.email)).toBe(1);
  });
});
