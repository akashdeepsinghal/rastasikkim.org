import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import {
  chooseFilter,
  createDraftApplication,
  createPerson,
  createReview,
  createSentApplication,
  emailsTo,
  latestEmailTo,
  remindersOpen,
  setDecision,
  signInToAdmin,
  teamInbox,
  uniquePhone,
  whatsappReminderOpen,
} from "./helpers/admin";
import { supabaseReady, supabaseSkipReason, uniqueEmail } from "./helpers/auth";
import { settleAnimations } from "./helpers/motion";

/*
 * The applications list (docs/admin-handoff.md, "Applications list"). Every test
 * makes its own applications with unique names and searches for them, so other
 * local data does not matter.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

/** One application in the list: a table row on wide screens, a card on phones. */
function entry(page: Page, business: string) {
  return page
    .getByRole("row", { name: new RegExp(business) })
    .or(page.getByRole("listitem").filter({ hasText: business }))
    .first();
}

async function openAsLead(page: Page) {
  const lead = await createPerson("lead-list", ["lead"]);
  await page.goto("/admin");
  await signInToAdmin(page, lead.email);
  await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
  return lead;
}

/** The fill of a filter in use: the ink token. */
const ink = "rgb(31, 26, 23)";

async function search(page: Page, text: string) {
  await page.getByRole("searchbox", { name: "Search applications" }).fill(text);
}

test.describe("applications list", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a lead finds an application by search and help area, with its checks", async ({ page }) => {
    const n = unique();
    const business = `List Biz ${n}`;
    await createSentApplication("list", {
      you: {
        fullName: `Founder ${n}`,
        email: uniqueEmail("list"),
        phone: uniquePhone(),
        location: "Mangan / Gangtok",
      },
      business: {
        businessName: business,
        building: "Tea",
        started: "not-yet",
        stage: "growing",
        teamSize: "1",
      },
      help: { areas: ["operations"], challenge: "Cash", goal: "Grow", whyRasta: "Help" },
      commitment: { hours: "not-sure", sessions: "yes", consent: true },
    });
    await openAsLead(page);

    await search(page, business);
    // The search text goes after the #, so it never reaches the server or its logs.
    await expect(page).toHaveURL(
      new RegExp(`#q=${encodeURIComponent(business).replace(/%20/g, "(%20|\\+)")}`),
    );
    expect(new URL(page.url()).search).not.toContain("q=");

    const row = entry(page, business);
    await expect(row).toBeVisible();
    await expect(row).toContainText(`Founder ${n}, Mangan / Gangtok`);
    await expect(row).toContainText("Place not clear, and 3 more");
    await expect(row).toContainText("Growing");
    await expect(row).toContainText("Operations");
    await expect(row).toContainText("In review");

    const areas = page.getByRole("group", { name: "Filter by help needed" });
    await areas.getByRole("button", { name: /^Operations/ }).click();
    await expect(row).toBeVisible();
    await areas.getByRole("button", { name: /^Operations/ }).click();
    await areas.getByRole("button", { name: /^Funding readiness/ }).click();
    await expect(page.getByRole("heading", { name: "No applications match" })).toBeVisible();

    // Filters survive a reload (they are in the URL).
    await page.reload();
    await expect(page.getByRole("heading", { name: "No applications match" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search applications" })).toHaveValue(
      business,
    );
  });

  test("search finds sent applications and drafts by phone number", async ({ page }) => {
    const n = unique();
    const phone = uniquePhone();
    const draftPhone = uniquePhone();
    const you = { fullName: `Founder ${n}`, email: uniqueEmail("phone"), location: "Gangtok" };
    await createSentApplication("by-phone", {
      you: { ...you, phone },
      business: { businessName: `Dial Biz ${n}` },
    });
    await createDraftApplication("by-phone-draft", {
      you: { ...you, email: uniqueEmail("phone-draft"), phone: draftPhone },
      business: { businessName: `Dial Draft ${n}` },
    });
    await openAsLead(page);

    await search(page, `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`);
    await expect(entry(page, `Dial Biz ${n}`)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Showing" })).toHaveText(
      /^Showing 1 of \d+$/,
    );
    // It survives a reload, like any other search.
    await page.reload();
    await expect(entry(page, `Dial Biz ${n}`)).toBeVisible();

    await search(page, "+91 00000 00000");
    await expect(page.getByRole("heading", { name: "No applications match" })).toBeVisible();

    await page.getByRole("button", { name: /^Draft/ }).click();
    await search(page, draftPhone);
    await expect(entry(page, `Dial Draft ${n}`)).toBeVisible();
  });

  test("the top bar searches from every admin page", async ({ page }) => {
    const n = unique();
    const { id } = await createSentApplication("top", {
      business: { businessName: `Top Biz ${n}` },
    });
    await openAsLead(page);
    const top = page.getByRole("searchbox", { name: "Search all applications" });
    const inList = page.getByRole("searchbox", { name: "Search applications" });

    // On the list, the two boxes stay in step.
    await top.fill(`Top Biz ${n}`);
    await expect(inList).toHaveValue(`Top Biz ${n}`);
    await expect(entry(page, `Top Biz ${n}`)).toBeVisible();
    await inList.fill("");
    await expect(top).toHaveValue("");

    // A tab left behind does not hide results searched for from another page.
    await page.getByRole("button", { name: /^Declined/ }).click();
    await inList.fill(`Top Biz ${n}`);
    await expect(page.getByRole("heading", { name: "No applications match" })).toBeVisible();
    await page.getByRole("button", { name: /^All/ }).click();
    await entry(page, `Top Biz ${n}`)
      .getByRole("link", { name: new RegExp(`Top Biz ${n}`) })
      .click();
    await expect(page).toHaveURL(new RegExp(id));
    for (let i = 0; i < 2; i++) {
      await expect(inList).toBeHidden();
      await expect(top).toHaveValue("");
      await top.fill(`Top Biz ${n}`);
      await top.press("Enter");
      await expect(inList).toHaveValue(`Top Biz ${n}`);
      await expect(top).toHaveValue(`Top Biz ${n}`);
      expect(new URL(page.url()).search).toBe("?tab=all");
      await expect(entry(page, `Top Biz ${n}`)).toBeVisible();
      // Leave from another tab, then search again from the Team page.
      await page.getByRole("button", { name: /^Declined/ }).click();
      await page.getByRole("link", { name: "Team", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Team" })).toBeVisible();
    }
  });

  test("the list says when filters hide applications, and clears them", async ({ page }) => {
    const n = unique();
    const you = { fullName: `Founder ${n}`, email: uniqueEmail("count"), phone: uniquePhone() };
    await createSentApplication("count-a", {
      you: { ...you, location: "Gangtok" },
      business: { businessName: `Count A ${n}` },
    });
    await createSentApplication("count-b", {
      you: { ...you, location: "Mangan" },
      business: { businessName: `Count B ${n}` },
    });
    await openAsLead(page);
    const clear = page.getByRole("button", { name: "Clear filters" });
    // Not just any status: the dev server's own badge is one too.
    const showing = page.getByRole("status").filter({ hasText: "Showing" });
    await expect(clear).toBeHidden();

    await search(page, n);
    await expect(showing).toHaveText(/^Showing 2 of \d+$/);
    await page.getByRole("combobox", { name: "Sort" }).selectOption("new");
    await chooseFilter(page, "Based in", "Gangtok district");
    await expect(showing).toHaveText(/^Showing 1 of \d+$/);
    await expect(entry(page, `Count B ${n}`)).toBeHidden();

    // Clearing keeps the tab and sort order.
    await clear.click();
    await expect(clear).toBeHidden();
    await expect(page.getByRole("button", { name: "Based in: Any place" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search applications" })).toHaveValue("");
    await expect(page.getByRole("combobox", { name: "Sort" })).toHaveValue("new");
    await expect(entry(page, `Count B ${n}`)).toBeVisible();
  });

  test("a filter takes several choices, and keeps them in the link", async ({ page }) => {
    const n = unique();
    for (const stage of ["idea", "selling", "growing"]) {
      await createSentApplication(`multi-${stage}`, {
        business: { businessName: `Multi ${stage} ${n}`, stage },
      });
    }
    await openAsLead(page);
    await search(page, n);
    const showing = page.getByRole("status").filter({ hasText: "Showing" });
    await expect(showing).toHaveText(/^Showing 3 of \d+$/);

    await chooseFilter(page, "Business today", "Selling regularly", "Growing");
    const both = page.getByRole("button", { name: "Business today: Selling regularly, Growing" });
    await expect(both.getByText("+1", { exact: true })).toBeVisible();
    // In use, so it stands out; one with nothing chosen does not.
    await expect(both).toHaveCSS("background-color", ink);
    await expect(page.getByRole("button", { name: "Based in: Any place" })).not.toHaveCSS(
      "background-color",
      ink,
    );
    const commitment = page.getByRole("combobox", { name: "Time commitment" });
    await expect(commitment).not.toHaveCSS("background-color", ink);
    await expect(showing).toHaveText(/^Showing 2 of \d+$/);
    await expect(entry(page, `Multi selling ${n}`)).toBeVisible();
    await expect(entry(page, `Multi growing ${n}`)).toBeVisible();
    await expect(entry(page, `Multi idea ${n}`)).toBeHidden();
    expect(new URL(page.url()).searchParams.getAll("stage")).toEqual(["selling", "growing"]);

    await page.reload();
    await expect(both).toBeVisible();
    await expect(showing).toHaveText(/^Showing 2 of \d+$/);

    // Open, it passes the accessibility checks, and one press clears it.
    await both.click();
    const popup = page.getByRole("dialog", { name: "Business today" });
    await expect(popup.getByRole("checkbox", { checked: true })).toHaveCount(2);
    await settleAnimations(page);
    const { violations } = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .include("main")
      .analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    await popup.getByRole("button", { name: "Any stage" }).click();
    await expect(showing).toHaveText(/^Showing 3 of \d+$/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Business today: Any stage" })).not.toHaveCSS(
      "background-color",
      ink,
    );
    await commitment.selectOption("yes");
    await expect(commitment).toHaveCSS("background-color", ink);
  });

  test("the All tab filters by status, several at once, and other tabs do not", async ({
    page,
  }) => {
    const n = unique();
    for (const status of ["in_review", "interview", "waitlisted"] as const) {
      const app = await createSentApplication(`status-${status}`, {
        business: { businessName: `Status ${status} ${n}` },
      });
      if (status !== "in_review") await setDecision(app.id, status);
    }
    await openAsLead(page);
    await search(page, n);
    const showing = page.getByRole("status").filter({ hasText: "Showing" });
    await expect(showing).toHaveText(/^Showing 3 of \d+$/);

    await chooseFilter(page, "Status", "In review", "Interview");
    await expect(showing).toHaveText(/^Showing 2 of \d+$/);
    await expect(entry(page, `Status waitlisted ${n}`)).toBeHidden();
    await page.reload();
    await expect(page.getByRole("button", { name: "Status: In review, Interview" })).toBeVisible();
    await expect(showing).toHaveText(/^Showing 2 of \d+$/);

    await page
      .getByRole("group", { name: "Show", exact: true })
      .getByRole("button", { name: /^Waitlist/ })
      .click();
    await expect(page.getByRole("button", { name: /^Status:/ })).toHaveCount(0);
    await expect(entry(page, `Status waitlisted ${n}`)).toBeVisible();
  });

  test("a lead moves applications to interview, or declines them, then undoes it", async ({
    page,
  }) => {
    const n = unique();
    await createSentApplication("bulk-a", { business: { businessName: `Bulk A ${n}` } });
    await createSentApplication("bulk-b", { business: { businessName: `Bulk B ${n}` } });
    await openAsLead(page);
    await search(page, n);

    await page.getByRole("checkbox", { name: `Select Bulk A ${n}` }).check();
    await page.getByRole("checkbox", { name: `Select Bulk B ${n}` }).check();
    await expect(page.getByText("2 selected")).toBeVisible();
    // Pinned to the bottom of the screen, wherever the page is scrolled to.
    const strip = page.getByRole("group", { name: "Selected applications" });
    for (const y of [0, 100_000]) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await expect
        .poll(async () => {
          const box = await strip.boundingBox();
          return box && page.viewportSize()!.height - (box.y + box.height);
        })
        .toBe(16);
    }
    await page.getByRole("button", { name: "Move to interview" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Moved 2 applications to Interview." }),
    ).toBeVisible();
    await expect(entry(page, `Bulk A ${n}`)).toContainText("Interview");
    await expect(entry(page, `Bulk B ${n}`)).toContainText("Interview");

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Undone." })).toBeVisible();
    await expect(entry(page, `Bulk A ${n}`)).toContainText("In review");
    await expect(entry(page, `Bulk B ${n}`)).toContainText("In review");

    // Declining works the same way, and leaves the other application alone.
    await page.getByRole("checkbox", { name: `Select Bulk A ${n}` }).check();
    await strip.getByRole("button", { name: "Decline" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Moved 1 application to Declined." }),
    ).toBeVisible();
    await expect(entry(page, `Bulk A ${n}`)).toContainText("Declined");
    await expect(entry(page, `Bulk B ${n}`)).toContainText("In review");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(entry(page, `Bulk A ${n}`)).toContainText("In review");
  });

  test("a lead assigns applications to one person, who finds them, and a new choice replaces them", async ({
    page,
    browser,
  }) => {
    const n = unique();
    const a = await createSentApplication("assign-a", {
      business: { businessName: `Assign A ${n}` },
    });
    await createSentApplication("assign-b", { business: { businessName: `Assign B ${n}` } });
    const bea = await createPerson("reviewer-bea", ["reviewer"], `Bea ${n}`);
    await createPerson("reviewer-cem", ["reviewer"], `Cem ${n}`);
    await openAsLead(page);
    await search(page, n);

    const assignBoth = async (person: string) => {
      await page.getByRole("checkbox", { name: `Select Assign A ${n}` }).check();
      await page.getByRole("checkbox", { name: `Select Assign B ${n}` }).check();
      await page.getByRole("button", { name: "Assign", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Assign to one person" });
      await dialog.getByRole("radio", { name: new RegExp(person) }).check();
      await dialog.getByRole("button", { name: "Assign", exact: true }).click();
      await expect(
        page.getByRole("status").filter({ hasText: `Assigned 2 applications to ${person}.` }),
      ).toBeVisible();
    };
    await expect(entry(page, `Assign A ${n}`).getByText(/^(Assigned to )?-$/)).toBeVisible();
    await assignBoth(`Bea ${n}`);
    await expect(entry(page, `Assign A ${n}`)).toContainText(`Bea ${n}`);
    await assignBoth(`Cem ${n}`);
    await expect(entry(page, `Assign A ${n}`)).toContainText(`Cem ${n}`);
    await expect(entry(page, `Assign A ${n}`)).not.toContainText(`Bea ${n}`);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(entry(page, `Assign B ${n}`)).toContainText(`Bea ${n}`);

    // On the application page, a lead clears one.
    await entry(page, `Assign B ${n}`)
      .getByRole("link", { name: new RegExp(`Assign B ${n}`) })
      .click();
    const assignedTo = page.getByRole("combobox", { name: "Assigned to" });
    await expect(assignedTo.locator("option:checked")).toHaveText(`Bea ${n}`);
    await assignedTo.selectOption({ label: "Nobody" });
    await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
    await page.reload();
    await expect(assignedTo.locator("option:checked")).toHaveText("Nobody");

    // Bea finds hers with the filter, and cannot assign.
    const context = await browser.newContext();
    const beaPage = await context.newPage();
    await beaPage.goto("/admin");
    await signInToAdmin(beaPage, bea.email);
    await chooseFilter(beaPage, "Assigned to", "Assigned to me");
    await expect(beaPage.getByRole("status").filter({ hasText: "Showing" })).toHaveText(
      /^Showing 1 of \d+$/,
    );
    // Its own column on wide screens; a line on each card on phones.
    await expect(
      entry(beaPage, `Assign A ${n}`).getByText(/^(You|Assigned to you)$/),
    ).toBeVisible();
    await expect(beaPage.getByRole("checkbox")).toHaveCount(0);
    await beaPage.goto(`/admin/applications/${a.id}`);
    const review = beaPage.getByRole("complementary", { name: "Review" });
    await expect(review.getByText("Assigned to you")).toBeVisible();
    await expect(review.getByRole("combobox")).toHaveCount(0);
    await context.close();
  });

  test("a reviewer sets a sector and segments, and the list shows and filters by them", async ({
    page,
    browser,
  }) => {
    const n = unique();
    const app = await createSentApplication("sorted", {
      business: { businessName: `Sorted Biz ${n}`, building: "Honey" },
    });
    await createSentApplication("unsorted", { business: { businessName: `Unsorted Biz ${n}` } });
    const reviewer = await createPerson("reviewer-sorts", ["reviewer"], `Dee ${n}`);
    await page.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(page, reviewer.email);

    const saved = page.getByRole("status").filter({ hasText: "Saved." });
    await chooseFilter(page, "Sector", "Food and drink");
    await expect(saved).toBeVisible();
    // Ticked one after the other, without waiting for the first to save.
    await chooseFilter(
      page,
      "Segment",
      "D2C: its own product, straight to customers",
      "B2B: to businesses, shops, hotels or farmers",
    );
    await expect(saved).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Sector: Food and drink" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Segment: D2C.*B2B/ })).toBeVisible();

    // Three sectors at most.
    await chooseFilter(page, "Sector", "Tourism and hospitality", "Fashion, beauty and jewellery");
    await page.getByRole("button", { name: /^Sector:/ }).click();
    const sectors = page.getByRole("dialog", { name: "Sector" });
    await expect(sectors.getByRole("checkbox", { name: "Health and wellness" })).toBeDisabled();
    await sectors.getByRole("checkbox", { name: "Tourism and hospitality" }).uncheck();
    await sectors.getByRole("checkbox", { name: "Fashion, beauty and jewellery" }).uncheck();
    await page.keyboard.press("Escape");
    await expect(saved).toBeVisible();

    await page.goto("/admin");
    await search(page, n);
    await expect(entry(page, `Sorted Biz ${n}`)).toContainText("Food and drink · D2C, B2B");
    await chooseFilter(page, "Sector", "Food and drink", "Health and wellness");
    await expect(entry(page, `Sorted Biz ${n}`)).toBeVisible();
    await expect(page.getByText(`Unsorted Biz ${n}`)).toHaveCount(0);
    await expect(page).toHaveURL(/sector=food&sector=health/);
    await page.getByRole("button", { name: "Clear filters" }).click();
    await search(page, n);
    await chooseFilter(page, "Segment", "Segment not set");
    await expect(entry(page, `Unsorted Biz ${n}`)).toBeVisible();
    await expect(page.getByText(`Sorted Biz ${n}`, { exact: true })).toHaveCount(0);

    // Leads see who did it.
    const context = await browser.newContext();
    const leadPage = await context.newPage();
    const lead = await createPerson("lead-sorted", ["lead"]);
    await leadPage.goto(`/admin/applications/${app.id}`);
    await signInToAdmin(leadPage, lead.email);
    await expect(
      leadPage.getByText(`Dee ${n} set the category: Food and drink · D2C, B2B`).first(),
    ).toBeVisible();
    await context.close();
  });

  test("there is no queue: a reviewer opens on All, and sees one review without its score", async ({
    page,
  }) => {
    const n = unique();
    const business = `Open Biz ${n}`;
    const app = await createSentApplication("open", { business: { businessName: business } });
    const untouched = `Fresh Biz ${n}`;
    await createSentApplication("fresh", { business: { businessName: untouched } });
    const reviewer = await createPerson("reviewer-open", ["reviewer"]);
    const teammate = await createPerson("lead-scored", ["lead"]);
    await createReview(app.id, teammate.id, [4, 4, 4]);

    // An old bookmark to My queue opens All.
    await page.goto("/admin?tab=mine");
    await signInToAdmin(page, reviewer.email);
    await expect(page.getByRole("button", { name: /^All/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("button", { name: /^My queue/ })).toHaveCount(0);
    await search(page, n);
    await expect(entry(page, business)).toContainText("1 review");
    await expect(entry(page, business)).not.toContainText("4.0");
    await expect(entry(page, untouched)).toContainText("No reviews yet");
  });

  test("leads see drafts in the same list, open one read-only, and send a reminder", async ({
    page,
  }) => {
    const n = unique();
    const email = uniqueEmail("drafter");
    await createDraftApplication("draft-tab", {
      you: { fullName: `Drafter ${n}`, email, phone: uniquePhone() },
      business: { businessName: `Draft Biz ${n}`, building: `Secret plan ${n}` },
    });
    await openAsLead(page);

    await page.getByRole("button", { name: /^Draft/ }).click();
    await search(page, `Draft Biz ${n}`);
    const item = entry(page, `Draft Biz ${n}`);
    await expect(item).toContainText(`Drafter ${n}`);
    await expect(item).toContainText(`Secret plan ${n}`);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    await expect(item).toContainText("Stopped at step 2 of 5: About your business");

    if (!remindersOpen()) {
      await expect(item.getByRole("button", { name: "Email a reminder" })).toBeDisabled();
      await expect(
        page.getByRole("main").getByText(/Applications have closed, so reminders are off\./),
      ).toBeVisible();
    } else {
      // One reminder a day; replies go to the team. The email goes to the local mail catcher.
      await item.getByRole("button", { name: "Email a reminder" }).click();
      await expect(item.getByRole("status")).toHaveText("Reminder sent.");
      await expect(item.getByRole("button", { name: "Reminder sent today" })).toBeDisabled();
      await expect.poll(() => emailsTo(page.request, email)).toBe(1);
      expect(await latestEmailTo(page.request, email)).toMatchObject({
        subject: "Your RASTA application is not sent yet",
        replyTo: [teamInbox],
      });
    }

    await item.getByRole("link", { name: new RegExp(`Draft Biz ${n}`) }).click();
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: `Draft Biz ${n}` })).toBeVisible();
    await expect(main.getByRole("heading", { name: "Not sent yet" })).toBeVisible();
    await expect(main.getByRole("link", { name: email })).toBeVisible();
    // WhatsApp opens with a reminder typed in, until 10 PM on the deadline day.
    await expect(main.getByRole("link", { name: /^WhatsApp/ })).toHaveAttribute(
      "href",
      whatsappReminderOpen()
        ? /^https:\/\/wa\.me\/91\d{10}\?text=Hello%2C%20I%E2%80%99m%20.*rastasikkim\.org%2Fapply/
        : /^https:\/\/wa\.me\/91\d{10}$/,
    );
    // Still the founder's to change, and nothing to review yet.
    await expect(main.getByRole("button", { name: /^Edit/ })).toHaveCount(0);
    await expect(main.getByRole("heading", { name: "Worth checking" })).toHaveCount(0);
    await expect(main.getByRole("complementary", { name: "Review" })).toHaveCount(0);
  });

  test("the journey counts each stage, and a tile opens the applications it counts", async ({
    page,
  }) => {
    const n = unique();
    await createDraftApplication("journey", { you: { fullName: `Journey Drafter ${n}` } });
    const { id } = await createSentApplication("journey", {
      business: { businessName: `Journey Biz ${n}` },
    });
    await setDecision(id, "interview");
    await openAsLead(page);

    const journey = page.getByRole("region", { name: "Application journey" });
    await expect(journey.getByRole("button")).toHaveText([
      /^\d+ Applications? \d+ still in review$/,
      /^\d+ Drafts? Started, not sent yet$/,
      /^\d+ Interview In this round now$/,
      /^\d+ Shortlisted (One step from accepted|No one yet)$/,
      /^\d+ Accepted \d+ of \d+ places open$/,
    ]);

    // The tile counts the whole stage, so it drops a search that would hide some of it.
    await search(page, "no such application");
    await journey.getByRole("button", { name: /Interview/ }).click();
    await expect(page.getByRole("searchbox", { name: "Search applications" })).toHaveValue("");
    await expect(page.getByRole("button", { name: /^Interview/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(entry(page, `Journey Biz ${n}`)).toBeVisible();
    await journey.getByRole("button", { name: /Draft/ }).click();
    await expect(entry(page, `Journey Drafter ${n}`)).toBeVisible();
  });

  test("reviewers get no drafts, checkboxes or bulk actions", async ({ page }) => {
    const n = unique();
    const draft = await createDraftApplication("hidden-draft", {
      you: { fullName: `Hidden Drafter ${n}` },
    });
    const reviewer = await createPerson("reviewer-limits", ["reviewer"]);
    await page.goto("/admin");
    await signInToAdmin(page, reviewer.email);
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();

    await expect(page.getByRole("button", { name: /Draft/ })).toHaveCount(0);
    await expect(page.getByRole("checkbox")).toHaveCount(0);
    const response = await page.goto("/admin?tab=draft");
    const rsc = await (
      await page.request.get("/admin?tab=draft", { headers: { RSC: "1" } })
    ).text();
    expect(await response!.text()).not.toContain(`Hidden Drafter ${n}`);
    expect(rsc).not.toContain(`Hidden Drafter ${n}`);

    await page.goto(`/admin/applications/${draft.id}`);
    await expect(
      page.getByRole("heading", { name: "We couldn’t find that application" }),
    ).toBeVisible();
  });

  test("on a phone, applications are cards and the help areas scroll sideways", async ({
    page,
  }) => {
    const n = unique();
    const business = `Phone Biz ${n}`;
    await createSentApplication("phone", { business: { businessName: business } });
    await page.setViewportSize({ width: 390, height: 844 });
    await openAsLead(page);
    await search(page, business);

    await expect(page.getByRole("table")).toBeHidden();
    await expect(page.getByRole("listitem").filter({ hasText: business })).toBeVisible();
    const areas = page.getByRole("group", { name: "Filter by help needed" });
    const scrolls = await areas.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(scrolls).toBe(true);
    // Nothing on the page is wider than the screen.
    const pageScrolls = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(pageScrolls).toBe(false);
  });
});
