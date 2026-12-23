import { expect, test, type Page } from "@playwright/test";

import {
  accessToken,
  applicantStatus,
  assignReviewer,
  createPerson,
  createReview,
  createSentApplication,
  restAs,
  rpcAs,
  signInToAdmin,
} from "./helpers/admin";
import { supabaseReady, supabaseSkipReason } from "./helpers/auth";

/*
 * Scoring, independent reviews, decisions and the audit log
 * (docs/admin-handoff.md, "Scoring", "Decisions and results").
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

async function score(page: Page, founder: string, business: string, fit: string) {
  const panel = page.getByRole("region", { name: "Your review" });
  await panel
    .getByRole("group", { name: "Founder" })
    .getByRole("button", { name: founder })
    .click();
  await panel
    .getByRole("group", { name: "Business" })
    .getByRole("button", { name: business })
    .click();
  await panel.getByRole("group", { name: "Fit" }).getByRole("button", { name: fit }).click();
  return panel;
}

test.describe("reviews and decisions", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a reviewer goes from sign-in to a submitted review, then the next application, without the list", async ({
    page,
  }) => {
    const n = unique();
    const first = await createSentApplication("queue-1", {
      business: { businessName: `First ${n}` },
    });
    const second = await createSentApplication("queue-2", {
      business: { businessName: `Second ${n}` },
    });
    const reviewer = await createPerson("reviewer-flow", ["reviewer"], `Rina ${n}`);
    const teammate = await createPerson("reviewer-mate", ["reviewer"], `Ravi ${n}`);
    await assignReviewer(first.id, reviewer.id);
    await assignReviewer(second.id, reviewer.id);
    await createReview(first.id, teammate.id, [4, 4, 4], `Teammate note ${n}`);

    await page.goto("/admin");
    await signInToAdmin(page, reviewer.email);
    await page.getByRole("link", { name: new RegExp(`First ${n}`) }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/applications/${first.id}$`));
    await expect(page.getByRole("navigation", { name: "Your queue" })).toContainText(
      "1 of 2 in your queue",
    );

    // Before submitting: no teammate's note or score, on the page or in its payload.
    await expect(page.getByRole("heading", { name: "Team reviews" })).toHaveCount(0);
    const html = await (await page.request.get(`/admin/applications/${first.id}`)).text();
    const rsc = await (
      await page.request.get(`/admin/applications/${first.id}`, { headers: { RSC: "1" } })
    ).text();
    for (const body of [html, rsc]) expect(body).not.toContain(`Teammate note ${n}`);

    const panel = await score(
      page,
      "3: Clear effort, with specifics",
      "2: Clear idea, no regular buyers yet",
      "4: Specific goal, at exactly the right time",
    );
    await expect(panel.getByText("2 answers left")).toBeVisible();
    await panel
      .getByRole("group", { name: "What should happen next" })
      .getByRole("button", { name: "Interview" })
      .click();
    await panel.getByRole("textbox", { name: "Why?" }).fill(`My note ${n}`);
    await panel.getByRole("button", { name: "Submit review" }).click();

    // Now the team's reviews: scores averaged per review, then together.
    const team = page.getByRole("region", { name: "Team reviews" });
    await expect(team).toContainText(`Teammate note ${n}`);
    await expect(team).toContainText("3.5 out of 4");
    await expect(team).toContainText(`My note ${n}`);

    await page.getByRole("link", { name: "Next application" }).first().click();
    await expect(page).toHaveURL(new RegExp(`/admin/applications/${second.id}$`));
    await expect(page.getByRole("heading", { level: 1, name: `Second ${n}` })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your review" })).toBeVisible();
  });

  test("a reviewer cannot get a teammate's score before submitting: not by API, list function or sorting", async ({
    page,
  }) => {
    const n = unique();
    const business = `Hidden Score ${n}`;
    const app = await createSentApplication("hidden-score", {
      business: { businessName: business },
    });
    const reviewer = await createPerson("reviewer-hidden", ["reviewer"]);
    const teammate = await createPerson("lead-scorer", ["lead"]);
    await assignReviewer(app.id, reviewer.id);
    await createReview(app.id, teammate.id, [4, 4, 4], `Hidden note ${n}`);

    await page.goto("/admin");
    await signInToAdmin(page, reviewer.email);
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
    const token = await accessToken(page.context());

    const rows = await (
      await restAs(page.request, token, `application_reviews?application_id=eq.${app.id}&select=*`)
    ).json();
    expect(rows).toEqual([]);
    const list = (await (
      await rpcAs(page.request, token, "admin_application_list", { p_type: "local" })
    ).json()) as {
      id: string;
      score: number | null;
      reviews_done: number;
    }[];
    expect(list.find((r) => r.id === app.id)).toMatchObject({ score: null, reviews_done: 1 });

    await page.goto(`/admin?tab=all&sort=score#q=${encodeURIComponent(business)}`);
    const row = page
      .getByRole("row", { name: new RegExp(business) })
      .or(page.getByRole("listitem").filter({ hasText: business }))
      .first();
    await expect(row).toBeVisible();
    await expect(row).not.toContainText("4.0");

    // After submitting their own review, the teammate's appears.
    await page.goto(`/admin/applications/${app.id}`);
    const panel = await score(
      page,
      "2: Some effort, few specifics",
      "2: Clear idea, no regular buyers yet",
      "2: We can help, but the goal is vague",
    );
    await panel
      .getByRole("group", { name: "What should happen next" })
      .getByRole("button", { name: "Decline" })
      .click();
    await panel.getByRole("textbox", { name: "Why?" }).fill("Too early.");
    await panel.getByRole("button", { name: "Submit review" }).click();
    await expect(page.getByRole("region", { name: "Team reviews" })).toContainText(
      `Hidden note ${n}`,
    );
    const after = await (
      await restAs(
        page.request,
        token,
        `application_reviews?application_id=eq.${app.id}&select=notes`,
      )
    ).json();
    expect(after).toHaveLength(2);
  });

  test("a lead decides, can undo, and it is logged; the applicant's status does not change", async ({
    page,
  }) => {
    const n = unique();
    const business = `Decide ${n}`;
    const app = await createSentApplication("decide", { business: { businessName: business } });
    const reviewer = await createPerson("reviewer-decide", ["reviewer"], `Reviewer ${n}`);
    await createReview(app.id, reviewer.id, [3, 3, 3]);
    const lead = await createPerson("lead-decide", ["lead"], `Lead ${n}`);

    await page.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(page, lead.email);
    await expect(page.getByRole("region", { name: "Team reviews" })).toContainText("3.0 out of 4");

    await page
      .getByRole("region", { name: "Decision" })
      .getByRole("button", { name: "Accept" })
      .click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toContainText(`Accept ${business}?`);
    await confirm.getByRole("button", { name: "Accept" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Only the team can see this" }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Accepted", { exact: true }).first(),
    ).toBeVisible();
    expect(await applicantStatus(app.id)).toBe("submitted");

    const history = page.getByRole("region", { name: "History" });
    await expect(history).toContainText(`Lead ${n} set the decision to Accepted`);
    // Assigned by the test setup, which acts as no one in particular.
    await expect(history).toContainText(`The team assigned Reviewer ${n}`);

    await page.getByRole("button", { name: "Undo decision" }).click();
    await expect(
      page.getByRole("region", { name: "Decision" }).getByRole("button", { name: "Interview" }),
    ).toBeVisible();
    await expect(history).toContainText(`Lead ${n} set the decision to In review`);
  });

  test("a reviewer steps aside; leads see why, and that it needs a reviewer", async ({
    page,
    browser,
  }) => {
    const n = unique();
    const business = `Aside ${n}`;
    const app = await createSentApplication("aside", { business: { businessName: business } });
    const reviewer = await createPerson("reviewer-aside", ["reviewer"], `Rev Aside ${n}`);
    await assignReviewer(app.id, reviewer.id);

    await page.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(page, reviewer.email);
    await page.getByRole("button", { name: "I know this founder" }).click();
    await page
      .getByRole("textbox", { name: "Why should someone else review this?" })
      .fill(`My cousin ${n}`);
    await page.getByRole("button", { name: "Step aside" }).click();
    await expect(page.getByRole("heading", { name: "You stepped aside" })).toBeVisible();

    const leadContext = await browser.newContext();
    const leadPage = await leadContext.newPage();
    const lead = await createPerson("lead-aside", ["lead"]);
    await leadPage.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(leadPage, lead.email);
    await expect(leadPage.getByRole("region", { name: "History" })).toContainText(
      `Rev Aside ${n} stepped aside: “My cousin ${n}”`,
    );
    await leadPage.goto(`/admin#q=${encodeURIComponent(business)}`);
    await expect(
      leadPage
        .getByRole("row", { name: new RegExp(business) })
        .or(leadPage.getByRole("listitem").filter({ hasText: business }))
        .first(),
    ).toContainText("No reviewers yet");
    await leadContext.close();
  });

  test("on a phone, Score this application jumps to the form and then hides", async ({ page }) => {
    const n = unique();
    const app = await createSentApplication("phone-score", {
      business: { businessName: `Phone Score ${n}` },
    });
    const reviewer = await createPerson("reviewer-phone", ["reviewer"]);
    await assignReviewer(app.id, reviewer.id);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(page, reviewer.email);

    const button = page.getByRole("link", { name: "Score this application" });
    await expect(button).toBeVisible();
    await button.click();
    await expect(page.getByRole("region", { name: "Your review" })).toBeInViewport();
    await expect(button).toBeHidden();
  });
});
