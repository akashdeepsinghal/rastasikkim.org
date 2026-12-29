import { expect, test, type Page } from "@playwright/test";

import { findStep } from "../../lib/forms/engine";
import { localForm } from "../../lib/forms/local";
import {
  accessToken,
  codeField,
  createDraftApplication,
  createPerson,
  createSentApplication,
  emailField,
  emailsTo,
  patchAs,
  restAs,
  rpcAs,
  setRoles,
  signInCodeFor,
  signInToAdmin,
  startAnonymousDraft,
} from "./helpers/admin";
import {
  signIn,
  signInLinkFor,
  supabaseReady,
  supabaseSkipReason,
  uniqueEmail,
} from "./helpers/auth";
import { expectSaved, fillStep } from "./helpers/forms";

const signInHeading = { name: "Sign in to review applications" } as const;

async function expectBlocked(page: Page): Promise<void> {
  await expect(
    page.getByRole("heading", { name: "This page is for the review team" }),
  ).toBeVisible();
}

/** Starts an application without signing in: the first autosave gives this browser an anonymous session. */
async function startAsAnonymousApplicant(page: Page): Promise<void> {
  await startAnonymousDraft(page.context());
  await page.goto("/apply");
  await fillStep(page, findStep(localForm, "you")!, { fullName: "Anon Applicant" });
  await expectSaved(page);
}

function userIdOf(token: string): string {
  return (JSON.parse(Buffer.from(token.split(".")[1]!, "base64url").toString()) as { sub: string })
    .sub;
}

test.describe("admin sign-in with an emailed code", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a team member signs in, sees the applications page and signs out", async ({ page }) => {
    const reviewer = await createPerson("reviewer", ["reviewer"], "Maya Rai");
    await page.goto("/admin");
    await expect(page.getByRole("heading", signInHeading)).toBeVisible();

    await signInToAdmin(page, reviewer.email);
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("button", { name: /Maya/ }).click();
    await expect(
      page.getByRole("banner").getByText("Role: Reviewer", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("heading", signInHeading)).toBeVisible();
  });

  test("a wrong code shows an error tied to the field", async ({ page }) => {
    const lead = await createPerson("lead-wrong", ["lead"]);
    await page.goto("/admin");
    await emailField(page).fill(lead.email);
    await page.getByRole("button", { name: "Email me a code" }).click();
    const real = await signInCodeFor(page.request, lead.email);

    const field = codeField(page);
    await field.fill(real === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(/doesn.t match, or it has expired/);
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  });

  test("a code filled in the moment the screen appears is still checked", async ({ page }) => {
    const lead = await createPerson("lead-fast-code", ["lead"]);
    await page.goto("/admin");
    await emailField(page).fill(lead.email);
    // Fills the field as soon as React adds it, as autofill can, before the page settles.
    await page.evaluate(() => {
      new MutationObserver((_, observer) => {
        const input = document.querySelector<HTMLInputElement>('input[name="code"]');
        if (!input) return;
        observer.disconnect();
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(input, "000000");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.getByRole("button", { name: "Email me a code" }).click();
    // The wrong code comes back as an error, so it was sent without a click.
    await expect(codeField(page)).toHaveAttribute("aria-invalid", "true");
  });

  test("an email that is not on the team gets the same screen, and no email", async ({ page }) => {
    const stranger = uniqueEmail("stranger");
    await page.goto("/admin");
    await emailField(page).fill(stranger);
    await page.getByRole("button", { name: "Email me a code" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expect(
      page.getByRole("main").getByText(`If ${stranger} is on the review team`),
    ).toBeVisible();
    await page.waitForTimeout(2000);
    expect(await emailsTo(page.request, stranger)).toBe(0);
  });

  test("signing in from an application's link lands on that application", async ({ page }) => {
    const application = await createSentApplication("deeplink");
    const lead = await createPerson("lead-deeplink", ["lead"]);
    await page.goto(`/admin/applications/${application.id}`);
    await expect(page.getByRole("heading", signInHeading)).toBeVisible();
    await expect(page.getByText(application.business)).toHaveCount(0);

    await signInToAdmin(page, lead.email);
    await expect(page).toHaveURL(new RegExp(`/admin/applications/${application.id}$`));
    await expect(page.getByRole("heading", { level: 1, name: application.business })).toBeVisible();
  });

  test("the button in the same email also signs a team member in", async ({ page }) => {
    const lead = await createPerson("lead-link", ["lead"]);
    await page.goto("/admin");
    await emailField(page).fill(lead.email);
    await page.getByRole("button", { name: "Email me a code" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.goto(await signInLinkFor(page.request, lead.email));
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();
  });

  test("taking someone off the team ends their access on the next page load", async ({ page }) => {
    const reviewer = await createPerson("reviewer-removed", ["reviewer"]);
    await page.goto("/admin");
    await signInToAdmin(page, reviewer.email);
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();

    await setRoles(reviewer.id, []);
    await page.reload();
    await expectBlocked(page);
  });
});

test.describe("a signed-in applicant can't read anything in admin", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("an anonymous applicant is blocked on every admin page, and no page or payload carries application data", async ({
    page,
  }) => {
    const other = await createSentApplication("hidden");
    await startAsAnonymousApplicant(page);

    for (const path of ["/admin", `/admin/applications/${other.id}`]) {
      const response = await page.goto(path);
      await expectBlocked(page);
      await expect(
        page.getByRole("main").getByText("signed in on this browser as an applicant"),
      ).toBeVisible();

      const html = await response!.text();
      expect(html).not.toContain(other.business);
      expect(html).not.toContain(other.founder);
      expect(html).not.toContain("applications sent so far");

      // The React Server Components payload a client-side navigation would fetch.
      const rsc = await (await page.request.get(path, { headers: { RSC: "1" } })).text();
      expect(rsc).not.toContain(other.business);
      expect(rsc).not.toContain(other.founder);
      expect(rsc).not.toContain("applications sent so far");
    }
  });

  test("an applicant signed in with email is blocked, by name, and pointed to their own status", async ({
    page,
  }) => {
    const email = uniqueEmail("applicant-admin");
    await signIn(page, email, "/apply/status");
    await page.goto("/admin");
    await expectBlocked(page);
    await expect(page.getByRole("main").getByText(email)).toBeVisible();
    await page.getByRole("link", { name: "See my application" }).click();
    await expect(page).toHaveURL(/\/apply\/status$/);
  });

  test("an applicant who signs in with an admin code is still blocked", async ({ page }) => {
    const applicant = await createPerson("applicant-code", []);
    const other = await createSentApplication("code");
    await page.goto(`/admin/applications/${other.id}`);
    await signInToAdmin(page, applicant.email);
    await expectBlocked(page);
    await expect(page.getByRole("main").getByText(applicant.email)).toBeVisible();
    await expect(page.getByText(other.business)).toHaveCount(0);
  });

  test("the database API returns only the applicant's own rows", async ({ page }) => {
    const other = await createSentApplication("api");
    await startAsAnonymousApplicant(page);
    const token = await accessToken(page.context());
    const me = userIdOf(token);
    const read = async (path: string) => {
      const response = await restAs(page.request, token, path);
      expect(response.status(), path).toBe(200);
      return (await response.json()) as Record<string, unknown>[];
    };

    const applications = await read("applications?select=id,applicant_id");
    expect(applications.length).toBeGreaterThan(0);
    expect(applications.every((a) => a.applicant_id === me)).toBe(true);
    expect(await read(`applications?id=eq.${other.id}&select=*`)).toEqual([]);

    expect(await read("profiles?select=id,roles")).toEqual([{ id: me, roles: [] }]);
    expect(await read("application_reviews?select=*")).toEqual([]);
    expect(await read("contact_messages?select=*")).toEqual([]);
    expect(await read("application_cofounders?select=*")).toEqual([]);
    const cohorts = await read("cohorts?select=status");
    expect(cohorts.every((c) => c.status === "open")).toBe(true);

    // The role checks are private: not callable through the API.
    expect((await rpcAs(page.request, token, "is_team")).status()).toBe(404);
    expect((await rpcAs(page.request, token, "is_lead")).status()).toBe(404);

    // Roles cannot be changed through the API.
    const patch = await patchAs(page.request, token, `profiles?id=eq.${me}`, { roles: ["lead"] });
    expect(patch.status()).toBeGreaterThanOrEqual(400);
    expect(await read("profiles?select=roles")).toEqual([{ roles: [] }]);
  });
});

test.describe("what the team reads through the API", () => {
  test.skip(!supabaseReady, supabaseSkipReason);

  test("a reviewer reads sent applications, never drafts, and no contact messages", async ({
    page,
  }) => {
    const sent = await createSentApplication("team-api");
    const draft = await createDraftApplication("team-api");
    const reviewer = await createPerson("reviewer-api", ["reviewer"]);
    await page.goto("/admin");
    await signInToAdmin(page, reviewer.email);
    await expect(page.getByRole("heading", { level: 1, name: "Applications" })).toBeVisible();

    const token = await accessToken(page.context());
    const read = async (path: string) =>
      (await (await restAs(page.request, token, path)).json()) as Record<string, unknown>[];

    const applications = await read("applications?select=id,status");
    expect(applications.some((a) => a.id === sent.id)).toBe(true);
    expect(applications.every((a) => a.status !== "draft")).toBe(true);
    expect(await read(`applications?id=eq.${draft.id}&select=*`)).toEqual([]);
    expect(await read("contact_messages?select=*")).toEqual([]);
  });
});
