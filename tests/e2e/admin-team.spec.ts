import { expect, test, type Page } from "@playwright/test";

import { createPerson, emailsTo, latestEmailTo, signInToAdmin, teamInbox } from "./helpers/admin";
import { supabaseReady, supabaseSkipReason, uniqueEmail } from "./helpers/auth";

/*
 * Leads manage the review team at /admin/team: add someone (creating their account
 * if needed), change their role, and take them off the team.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

async function signInAs(page: Page, role: "lead" | "reviewer") {
  const person = await createPerson(`${role}-team`, [role], `Team ${role} ${unique()}`);
  await page.goto("/admin/team");
  await signInToAdmin(page, person.email);
  return person;
}

test.describe("managing the team", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a lead adds, promotes and removes a team member", async ({ page }) => {
    await signInAs(page, "lead");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { name: "Team", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Team" })).toHaveAttribute("aria-current", "page");

    // A new person, who has never signed in.
    const email = uniqueEmail("new-reviewer");
    const name = `New Reviewer ${unique()}`;
    await expect(main.getByRole("textbox", { name: "Email" })).toHaveCount(0);
    await main.getByRole("button", { name: "Add someone" }).click();
    await expect(main.getByRole("textbox", { name: "Email" })).toBeFocused();
    await main.getByRole("textbox", { name: "Email" }).fill(email);
    await main.getByRole("textbox", { name: "Name (optional)" }).fill(name);
    await main.getByRole("button", { name: "Add to the team" }).click();
    await expect(main.getByRole("status")).toHaveText(
      `Added ${email} as a reviewer. We emailed them how to sign in.`,
    );
    const welcome = await latestEmailTo(page.request, email);
    expect(welcome).toMatchObject({
      subject: "You are on the RASTA review team",
      replyTo: [teamInbox],
    });
    expect(welcome?.text).toContain(`Hello ${name},`);
    expect(welcome?.text).toContain("/admin");

    const row = main.getByRole("listitem").filter({ hasText: email });
    await expect(row).toContainText(name);
    await expect(row).toContainText("Never signed in");

    // The form closes after adding, and its button gets the focus back. Adding them again
    // says they are already on the team.
    await expect(main.getByRole("textbox", { name: "Email" })).toHaveCount(0);
    await expect(main.getByRole("button", { name: "Add someone" })).toBeFocused();
    await main.getByRole("button", { name: "Add someone" }).click();
    await main.getByRole("textbox", { name: "Email" }).fill(email);
    await main.getByRole("button", { name: "Add to the team" }).click();
    await expect(main.getByRole("alert")).toContainText("already on the team");
    expect(await emailsTo(page.request, email)).toBe(1);
    // Escape closes the form and returns focus to its button.
    await main.getByRole("textbox", { name: "Email" }).press("Escape");
    await expect(main.getByRole("button", { name: "Add someone" })).toBeFocused();

    const role = row.getByRole("combobox", { name: `Role for ${name}` });
    await expect(role).toHaveValue("reviewer");
    await role.selectOption("lead");
    await expect(row.getByRole("status")).toHaveText("Now a lead.");
    await page.reload();
    await expect(
      main
        .getByRole("listitem")
        .filter({ hasText: email })
        .getByRole("combobox", { name: `Role for ${name}` }),
    ).toHaveValue("lead");

    const reloaded = main.getByRole("listitem").filter({ hasText: email });
    await reloaded.getByRole("button", { name: "Remove" }).click();
    const confirm = reloaded.getByRole("alertdialog", { name: `Remove ${name} from the team?` });
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Remove" }).click();
    await expect(main.getByRole("listitem").filter({ hasText: email })).toHaveCount(0);
  });

  test("a lead reminds only the people they choose who have never signed in", async ({ page }) => {
    const waiting = await createPerson("remind-me", ["reviewer"], `Waiting ${unique()}`);
    const other = await createPerson("leave-me", ["reviewer"], `Left out ${unique()}`);
    const me = await signInAs(page, "lead");
    const main = page.getByRole("main");
    const mine = await emailsTo(page.request, me.email);

    const open = main.getByRole("button", { name: "Send sign-in reminder" });
    await open.click();
    const panel = main.getByRole("region", { name: "Remind people who have never signed in" });
    await expect(panel.getByRole("checkbox", { name: waiting.email })).toBeChecked();
    // The lead has signed in, so they are not listed.
    await expect(panel.getByRole("checkbox", { name: me.email })).toHaveCount(0);

    // Leave out everyone else (other tests add people too).
    for (const box of await panel.getByRole("checkbox").all()) await box.uncheck();
    await expect(panel.getByRole("button", { name: "Send reminder" })).toBeDisabled();
    await panel.getByRole("checkbox", { name: waiting.email }).check();
    await panel.getByRole("button", { name: "Send to 1 person" }).click();
    await expect(main.getByRole("status")).toHaveText(`Reminded ${waiting.email}.`);
    await expect(open).toBeFocused();

    expect(await latestEmailTo(page.request, waiting.email)).toMatchObject({
      subject: "Reminder: sign in to RASTA Admin",
      replyTo: [teamInbox],
    });
    expect(await emailsTo(page.request, other.email)).toBe(0);
    expect(await emailsTo(page.request, me.email)).toBe(mine);

    // Escape closes the panel without sending.
    await open.click();
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    expect(await emailsTo(page.request, waiting.email)).toBe(1);
  });

  test("a lead cannot change their own role", async ({ page }) => {
    const me = await signInAs(page, "lead");
    const mine = page.getByRole("main").getByRole("listitem").filter({ hasText: me.email });
    await expect(mine).toContainText("(you)");
    await expect(mine.getByRole("combobox")).toHaveCount(0);
    await expect(mine.getByRole("button", { name: "Remove" })).toHaveCount(0);
  });

  test("a reviewer sees no team controls", async ({ page }) => {
    await signInAs(page, "reviewer");
    const main = page.getByRole("main");
    await expect(main.getByText("Only RASTA leads manage the team.")).toBeVisible();
    await expect(main.getByRole("button", { name: "Add someone" })).toHaveCount(0);
    await expect(main.getByRole("button", { name: "Send sign-in reminder" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Team" })).toHaveCount(0);
  });
});
