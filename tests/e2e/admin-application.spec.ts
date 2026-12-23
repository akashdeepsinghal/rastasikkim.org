import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { localForm } from "../../lib/forms/local";
import { createPerson, createSentApplication, signInToAdmin, uniquePhone } from "./helpers/admin";
import { supabaseReady, supabaseSkipReason, uniqueEmail } from "./helpers/auth";

/*
 * The application page (docs/admin-handoff.md, "Field map", "Display rules").
 * Each test makes its own applications.
 */

const unique = () => `${Date.now()}${Math.random().toString(36).slice(2, 6)}`;

async function signInAs(page: Page, roles: ("lead" | "reviewer")[], path: string) {
  const person = await createPerson(`${roles[0]}-page`, roles);
  await page.goto(path);
  await signInToAdmin(page, person.email);
  return person;
}

test.describe("application page", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("shows all 18 fields with the form's labels, blank ones as Not given", async ({ page }) => {
    const n = unique();
    const app = await createSentApplication("fields", {
      you: { fullName: `Only Name ${n}` },
      business: { businessName: `Fields Biz ${n}` },
    });
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: `Fields Biz ${n}` })).toBeVisible();

    const labels = localForm.steps.flatMap((s) => s.fields.map((f) => f.label));
    expect(labels).toHaveLength(18);
    for (const label of labels) {
      await expect(main.getByText(label, { exact: true }).first()).toBeVisible();
    }
    // Everything but the name, the business name and consent ("No") is blank.
    await expect(main.getByText("Not given", { exact: true })).toHaveCount(15);
    await expect(main.getByText("No email, phone and place.")).toBeVisible();
    await expect(main.getByText("Email, phone and place were left blank.")).toBeVisible();
  });

  test("long answers show the first 70 words and Read all N words", async ({ page }) => {
    const n = unique();
    const building = Array.from({ length: 120 }, (_, i) => `word${i + 1}`).join(" ");
    const app = await createSentApplication("long", {
      business: { businessName: `Long Biz ${n}`, building },
    });
    await signInAs(page, ["reviewer"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");
    await expect(main.getByText("word70…")).toBeVisible();
    await expect(main.getByText("word71", { exact: false })).toHaveCount(0);
    await main.getByRole("button", { name: "Read all 120 words" }).click();
    await expect(main.getByText(/word120$/)).toBeVisible();
    await expect(main.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  test("copies and downloads the whole application as text", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const n = unique();
    const building = Array.from({ length: 120 }, (_, i) => `word${i + 1}`).join(" ");
    const app = await createSentApplication("export", {
      business: { businessName: `Export Biz ${n}`, building },
    });
    await signInAs(page, ["reviewer"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");

    await main.getByRole("button", { name: "Copy details" }).click();
    await expect(main.getByRole("button", { name: "Copied", exact: true })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(`Export Biz ${n}`);
    expect(copied).toContain(building);
    expect(copied).toContain(app.id);

    const started = page.waitForEvent("download");
    await main.getByRole("button", { name: "Download" }).click();
    const file = await started;
    expect(file.suggestedFilename()).toBe(
      `rasta-export-biz-${n}-${app.id.slice(0, 8)}.txt`.toLowerCase(),
    );
    expect(await readFile(await file.path(), "utf8")).toBe(copied);
  });

  test("contact details link safely, and unsafe links stay text", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const n = unique();
    const app = await createSentApplication("links", {
      you: {
        fullName: `Links ${n}`,
        email: uniqueEmail("links"),
        phone: "98765 43210",
        location: "Gangtok",
        linkedin: "linkedin.com/in/someone",
      },
      business: { businessName: `Links Biz ${n}`, link: "javascript:alert(1)" },
    });
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");

    await expect(main.getByRole("link", { name: "Call 98765 43210" })).toHaveAttribute(
      "href",
      "tel:+919876543210",
    );
    await expect(main.getByRole("link", { name: /^WhatsApp 98765 43210/ })).toHaveAttribute(
      "href",
      "https://wa.me/919876543210",
    );
    const profile = main.getByRole("link", { name: "View profile" });
    await expect(profile).toHaveAttribute("href", "https://linkedin.com/in/someone");
    await expect(profile).toHaveAttribute("target", "_blank");
    await expect(profile).toHaveAttribute("rel", "noopener noreferrer");
    await expect(main.getByText("javascript:alert(1)")).toBeVisible();
    await expect(main.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(main.getByRole("button", { name: "Copy email" })).toBeVisible();
    await main.getByRole("button", { name: "Copy phone number" }).click();
    await expect(main.getByText("Copied phone number")).toBeAttached();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("98765 43210");
  });

  test("the record shows India time and when answers changed after sending", async ({ page }) => {
    const n = unique();
    const sentAt = new Date(Date.now() - 60 * 60 * 1000);
    const app = await createSentApplication(
      "edited",
      { business: { businessName: `Edited Biz ${n}` } },
      { answersUpdatedAt: new Date(sentAt.getTime() + 22_000 + 60 * 60 * 1000).toISOString() },
    );
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    const record = page.getByRole("region", { name: "Application record" });
    await expect(record.getByText("Edited after sending")).toBeVisible();
    await expect(
      record.getByText(/^\d{1,2} [A-Z][a-z]{2} \d{4}, \d{1,2}:\d{2} (am|pm)$/).first(),
    ).toBeVisible();
    await expect(record.getByText("Times are India time.")).toBeVisible();
  });

  test("applied twice: compare both, keep one, and undo", async ({ page }) => {
    const n = unique();
    const email = uniqueEmail("twice");
    const phone = uniquePhone();
    const first = await createSentApplication("twice-a", {
      you: { fullName: `Twin ${n}`, email, phone, location: "Gangtok" },
      business: { businessName: `Twin One ${n}` },
    });
    const second = await createSentApplication("twice-b", {
      you: { fullName: `twin ${n}`, email: email.toUpperCase(), phone, location: "Gangtok" },
      business: { businessName: `Twin Two ${n}` },
    });
    await signInAs(page, ["lead"], `/admin/applications/${first.id}`);
    const main = page.getByRole("main");
    await expect(
      main.getByText("Another application has the same email and phone number."),
    ).toBeVisible();
    await expect(main.getByText(`Twin Two ${n}`)).toBeVisible();

    await main.getByRole("button", { name: "Keep this one" }).click();
    await expect(main.getByText("You kept this one.")).toBeVisible();

    await page.goto(`/admin/applications/${second.id}`);
    await expect(
      page.getByRole("main").getByText("This application is marked as a duplicate of"),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Duplicate", { exact: true }).first(),
    ).toBeVisible();
    await page.getByRole("main").getByRole("button", { name: "Undo" }).click();
    await expect(
      page.getByRole("main").getByRole("button", { name: "Keep this one" }),
    ).toBeVisible();
  });

  test("reviewers can compare, but only leads keep one", async ({ page }) => {
    const n = unique();
    const email = uniqueEmail("twice-reviewer");
    const app = await createSentApplication("twice-r1", {
      you: { fullName: `R ${n}`, email, phone: uniquePhone(), location: "Gangtok" },
      business: { businessName: `R One ${n}` },
    });
    await createSentApplication("twice-r2", {
      you: { fullName: `R ${n}`, email, phone: uniquePhone(), location: "Gangtok" },
      business: { businessName: `R Two ${n}` },
    });
    await signInAs(page, ["reviewer"], `/admin/applications/${app.id}`);
    const main = page.getByRole("main");
    await expect(main.getByText(`R Two ${n}`)).toBeVisible();
    await expect(main.getByRole("button", { name: "Keep this one" })).toHaveCount(0);
  });

  test("a residency application's private field reaches leads only", async ({ page, browser }) => {
    const n = unique();
    const app = await createSentApplication(
      "residency",
      {
        founders: { fullName: `Resident ${n}`, city: "Pune", country: "IN" },
        startup: { startupName: `Resident Startup ${n}` },
        logistics: { needs: `Private need ${n}` },
      },
      { type: "residency" },
    );
    await signInAs(page, ["reviewer"], `/admin/applications/${app.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: `Resident Startup ${n}` }),
    ).toBeVisible();
    const html = await (await page.request.get(`/admin/applications/${app.id}`)).text();
    expect(html).not.toContain(`Private need ${n}`);

    const lead = await browser.newContext();
    const leadPage = await lead.newPage();
    await signInAs(leadPage, ["lead"], `/admin/applications/${app.id}`);
    await expect(leadPage.getByRole("main").getByText(`Private need ${n}`)).toBeVisible();
    await lead.close();
  });

  test("on a phone, nothing is wider than the screen", async ({ page }) => {
    const n = unique();
    const app = await createSentApplication("phone-page", {
      business: {
        businessName: `A very long business name that goes on and on and on ${n}`,
        link: `https://example.com/${"a".repeat(120)}`,
      },
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAs(page, ["lead"], `/admin/applications/${app.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("font-size", "28px");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false);
  });
});
