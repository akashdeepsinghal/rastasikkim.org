import { expect, test, type Page } from "@playwright/test";

import {
  createPerson,
  createSentApplication,
  recordAnswerEdit,
  signInToAdmin,
  uniquePhone,
} from "./helpers/admin";
import { supabaseReady, supabaseSkipReason, uniqueEmail } from "./helpers/auth";

/*
 * Leads correct a sent application's answers: one field with its pencil, or all of
 * them with "Edit answers". The team always sees what the founder sent.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

async function signInAs(page: Page, roles: ("lead" | "reviewer")[], path: string) {
  const person = await createPerson(`${roles[0]}-edit`, roles, `Edit ${roles[0]} ${unique()}`);
  await page.goto(path);
  await signInToAdmin(page, person.email);
  return person;
}

test.describe("editing answers", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a lead changes one answer with its pencil", async ({ page, isMobile }) => {
    const n = unique();
    const sentEmail = uniqueEmail("typo");
    const app = await createSentApplication("pencil", {
      you: { fullName: `Pencil ${n}`, email: sentEmail, phone: uniquePhone(), location: "Gangtok" },
      business: { businessName: `Pencil Biz ${n}` },
    });
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");
    const pencil = main.getByRole("button", { name: "Edit Your email" });

    if (!isMobile) {
      // Hidden until the row is hovered; on touch screens it always shows.
      await expect(pencil).toHaveCSS("opacity", "0");
      await main.getByText("Your email", { exact: true }).hover();
      await expect(pencil).toHaveCSS("opacity", "1");
    }
    await pencil.click();

    const input = main.getByRole("textbox", { name: "Your email" });
    await expect(input).toBeFocused();
    await expect(input).toHaveValue(sentEmail);

    // Escape cancels and puts focus back on the pencil.
    await input.fill("not-saved@example.com");
    await input.press("Escape");
    await expect(main.getByRole("textbox", { name: "Your email" })).toHaveCount(0);
    await expect(pencil).toBeFocused();
    await expect(main.getByRole("link", { name: sentEmail })).toBeVisible();

    await pencil.click();
    await main.getByRole("textbox", { name: "Your email" }).fill("not an email");
    await main.getByRole("button", { name: "Save", exact: true }).click();
    await expect(main.getByText("Enter an email address like name@example.com.")).toBeVisible();
    await expect(main.getByRole("textbox", { name: "Your email" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    const fixed = uniqueEmail("fixed");
    await main.getByRole("textbox", { name: "Your email" }).fill(fixed);
    await main.getByRole("textbox", { name: "Your email" }).press("Enter");
    await expect(main.getByRole("link", { name: fixed })).toBeVisible();
    await expect(main.getByRole("textbox", { name: "Your email" })).toHaveCount(0);

    // The team sees what the founder sent.
    await main.getByText("Edited by the team").click();
    await expect(main.getByText(/^Changed by you,/)).toBeVisible();
    await expect(main.getByText(sentEmail, { exact: true })).toBeVisible();
    await expect(main.getByText(/^By the team, /)).toBeVisible();

    await page.reload();
    await expect(page.getByRole("main").getByRole("link", { name: fixed })).toBeVisible();
    await expect(
      page.getByRole("main").getByText(/changed the answer to “Your email”$/),
    ).toBeVisible();
  });

  test("a lead edits every answer at once and saves them together", async ({ page }) => {
    const n = unique();
    const app = await createSentApplication("all", {
      you: {
        fullName: `All ${n}`,
        email: uniqueEmail("all"),
        phone: uniquePhone(),
        location: "Gangtok",
      },
      business: { businessName: `All Biz ${n}`, stage: "idea", building: "Pickles." },
      help: { areas: ["operations"] },
    });
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");

    await main.getByRole("button", { name: "Edit answers" }).click();
    await expect(main.getByText("Editing answers.")).toBeVisible();
    // The first answer takes focus, ready to type.
    await expect(main.getByRole("textbox", { name: "Your full name" })).toBeFocused();
    await expect(page.getByText("No changes yet")).toBeVisible();

    await main
      .getByRole("textbox", { name: "What is your business or startup called?" })
      .fill(`Renamed Biz ${n}`);
    await main
      .getByRole("radiogroup", { name: "Where is the business today?" })
      .getByRole("radio", { name: "Selling regularly" })
      .check();
    await main.getByRole("checkbox", { name: "Funding readiness" }).check();
    await main
      .getByRole("textbox", { name: "What are you building?" })
      .fill("Pickles and chutneys, sold in Gangtok markets.");
    await main.getByRole("textbox", { name: "Your full name" }).fill("");
    await expect(page.getByText("5 answers changed")).toBeVisible();

    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(main.getByText("Please answer this question.")).toBeVisible();
    await expect(page.getByText("Check the answers marked below.")).toBeVisible();

    await main.getByRole("textbox", { name: "Your full name" }).fill(`All Renamed ${n}`);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(main.getByRole("heading", { level: 1, name: `Renamed Biz ${n}` })).toBeVisible();
    await expect(main.getByRole("button", { name: "Edit answers" })).toBeFocused();
    await expect(main.getByText("Selling regularly", { exact: true })).toBeVisible();
    await expect(main.getByText("Funding readiness", { exact: true })).toBeVisible();
    await expect(main.getByText("Pickles and chutneys, sold in Gangtok markets.")).toBeVisible();
    await expect(main.getByText("Edited by the team")).toHaveCount(5);
  });

  test("Cancel leaves every answer as it was", async ({ page }) => {
    const n = unique();
    const app = await createSentApplication("cancel", {
      business: { businessName: `Cancel Biz ${n}` },
    });
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");
    await main.getByRole("button", { name: "Edit answers" }).click();
    await expect(main.getByRole("textbox", { name: "Your full name" })).toBeFocused();
    await main
      .getByRole("textbox", { name: "What is your business or startup called?" })
      .fill("Nope");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(main.getByRole("heading", { level: 1, name: `Cancel Biz ${n}` })).toBeVisible();
    await expect(main.getByText("Edited by the team")).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1, name: `Cancel Biz ${n}` }),
    ).toBeVisible();
  });

  test("reviewers cannot edit, but see what changed and what was sent", async ({ page }) => {
    const n = unique();
    const lead = await createPerson("lead-editor", ["lead"], `Lea Editor ${n}`);
    const app = await createSentApplication("seen", {
      you: {
        fullName: `Seen ${n}`,
        email: uniqueEmail("seen"),
        phone: uniquePhone(),
        location: "Namchi",
      },
    });
    await recordAnswerEdit(app.id, {
      step: "you",
      field: "location",
      before: "Namchi",
      after: "Ranipool",
      by: lead.id,
    });
    await signInAs(page, ["reviewer"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");

    await expect(main.getByText("Ranipool", { exact: true })).toBeVisible();
    await expect(main.getByRole("button", { name: "Edit answers" })).toHaveCount(0);
    await expect(main.getByRole("button", { name: /^Edit / })).toHaveCount(0);

    await main.getByText("Edited by the team").click();
    await expect(main.getByText(`Changed by Lea Editor ${n},`, { exact: false })).toBeVisible();
    await expect(main.getByText("Namchi", { exact: true })).toBeVisible();
  });
});
