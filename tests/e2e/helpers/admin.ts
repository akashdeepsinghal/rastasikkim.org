import { expect, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

import { localEnv, signInCodeFor, uniqueEmail } from "./auth";

/*
 * Admin test helpers. They write to the LOCAL Supabase stack with its secret key
 * (tests skip unless the app points at the local stack: see supabaseReady).
 */

const env = localEnv();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
export const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const mailpitUrl = env.MAILPIT_URL ?? "http://127.0.0.1:54324";

function service() {
  const key = env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("SUPABASE_SECRET_KEY is missing: run pnpm db:env");
  return createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type Role = "lead" | "reviewer";

/** An account with these roles, as `pnpm team add` would make it. */
export async function createPerson(prefix: string, roles: Role[], name?: string) {
  const email = uniqueEmail(prefix);
  const db = service();
  const { data, error } = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: name ? { full_name: name } : {},
  });
  if (error || !data.user) throw error ?? new Error("no user");
  if (roles.length > 0) {
    const updated = await db.from("profiles").update({ roles }).eq("id", data.user.id);
    if (updated.error) throw updated.error;
  }
  return { id: data.user.id, email };
}

export async function setRoles(id: string, roles: Role[]): Promise<void> {
  const { error } = await service().from("profiles").update({ roles }).eq("id", id);
  if (error) throw error;
}

/** A sent local application from a new applicant, with names that are easy to look for. */
type StepAnswers = Record<string, unknown>;

/** A phone number no other test uses, so tests never look like the same founder applying twice. */
export function uniquePhone(): string {
  return `7${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0")}`;
}

/**
 * A sent local application from a new applicant. `answers` replaces whole steps;
 * by default it has contact details and a business name only.
 */
export async function createSentApplication(
  label: string,
  answers: Record<string, StepAnswers> = {},
  options: { type?: "local" | "residency"; answersUpdatedAt?: string } = {},
) {
  const applicant = await createPerson(`applicant-${label}`, []);
  const defaults = {
    business: `Sent Business ${label} ${Date.now()}`,
    founder: `Founder ${label} ${Date.now()}`,
  };
  const business = (answers.business?.businessName as string | undefined) ?? defaults.business;
  const founder = (answers.you?.fullName as string | undefined) ?? defaults.founder;
  const now = new Date().toISOString();
  const { data, error } = await service()
    .from("applications")
    .insert({
      applicant_id: applicant.id,
      type: options.type ?? "local",
      status: "submitted",
      ...(options.answersUpdatedAt ? { answers_updated_at: options.answersUpdatedAt } : {}),
      answers: {
        you: {
          fullName: founder,
          email: applicant.email,
          phone: uniquePhone(),
          location: "Gangtok",
        },
        business: { businessName: business },
        ...answers,
      },
      applicant_name: founder,
      organisation_name: business,
      consented_at: now,
      submitted_at: now,
    })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id, business, founder, applicant };
}

/**
 * A lead's earlier change to one answer, written straight to the database (as
 * admin_edit_answers would) so a test can start from an edited application.
 */
export async function recordAnswerEdit(
  applicationId: string,
  edit: { step: string; field: string; before: unknown; after: unknown; by: string },
) {
  const db = service();
  const { data: app, error } = await db
    .from("applications")
    .select("answers")
    .eq("id", applicationId)
    .single();
  if (error) throw error;
  const answers = app.answers as Record<string, Record<string, unknown>>;
  const { error: updateError } = await db
    .from("applications")
    .update({
      answers: { ...answers, [edit.step]: { ...answers[edit.step], [edit.field]: edit.after } },
    })
    .eq("id", applicationId);
  if (updateError) throw updateError;
  const { error: insertError } = await db.from("application_answer_edits").insert({
    application_id: applicationId,
    step: edit.step,
    field: edit.field,
    before: edit.before,
    after: edit.after,
    edited_by: edit.by,
  });
  if (insertError) throw insertError;
}

/**
 * Gives this browser an anonymous session with an empty draft, as the first autosave
 * did while applications were open. It works after the deadline too, so tests of the
 * form itself never depend on the date.
 */
export async function startAnonymousDraft(context: BrowserContext): Promise<void> {
  const cookies: { name: string; value: string }[] = [];
  const db = createServerClient(supabaseUrl, publishableKey, {
    cookies: { getAll: () => [], setAll: (all) => void cookies.push(...all) },
  });
  const { error } = await db.auth.signInAnonymously();
  if (error) throw error;
  const { error: insertError } = await db.from("applications").insert({ type: "local" });
  if (insertError) throw insertError;
  await context.addCookies(
    cookies.map(({ name, value }) => ({ name, value, domain: "localhost", path: "/" })),
  );
}

/** Ticks choices in one of the list's filters that takes several, then closes it. */
export async function chooseFilter(page: Page, label: string, ...choices: string[]) {
  await page.getByRole("button", { name: new RegExp(`^${label}:`) }).click();
  const popup = page.getByRole("dialog", { name: label });
  for (const choice of choices) {
    // Sector and segment choices end with their count in the list: "Food and drink 12".
    const name = new RegExp(`^${choice.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( ?\\d+)?$`);
    await popup.getByRole("checkbox", { name }).check();
  }
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
}

/** A draft from a new applicant: leads read it, reviewers never do. */
export async function createDraftApplication(
  label: string,
  answers: Record<string, StepAnswers> = {},
) {
  const applicant = await createPerson(`drafter-${label}`, []);
  const { data, error } = await service()
    .from("applications")
    .insert({
      applicant_id: applicant.id,
      type: "local",
      answers: { you: { fullName: `Drafter ${label}` }, ...answers },
      applicant_name: (answers.you?.fullName as string | undefined) ?? `Drafter ${label}`,
    })
    .select("id")
    .single();
  if (error) throw error;
  return { id: data.id, applicant };
}

export { signInCodeFor };

/*
 * Facts from content/facts.ts, which is server-only: browser tests state them, as
 * pages.spec.ts does, and fail if the site disagrees.
 */
export const teamInbox = "rastasikkim@gmail.com";
/** Applications close at the end of 28 December 2026, India time. */
export const applicationsOpen = () => Date.now() <= Date.parse("2026-12-28T23:59:59.999+05:30");
export const remindersOpen = applicationsOpen;
/** WhatsApp messages to founders with drafts stop at 10 PM that day. */
export const whatsappReminderOpen = () => Date.now() < Date.parse("2026-12-28T22:00:00+05:30");
/** Release opens at the start of 6 January 2027, India time (or earlier in tests). */
export const resultsOpen = () =>
  process.env.ALLOW_EARLY_RESULTS === "true" ||
  Date.now() >= Date.parse("2027-01-06T00:00:00.000+05:30");

/** The newest email the local mail catcher holds for this address. */
export async function latestEmailTo(
  request: APIRequestContext,
  email: string,
): Promise<{ subject: string; replyTo: string[]; text: string } | null> {
  const query = encodeURIComponent(`to:"${email}"`);
  const search = (await (
    await request.get(`${mailpitUrl}/api/v1/search?query=${query}`)
  ).json()) as { messages: { ID: string }[] };
  const id = search.messages[0]?.ID;
  if (!id) return null;
  const message = (await (await request.get(`${mailpitUrl}/api/v1/message/${id}`)).json()) as {
    Subject: string;
    ReplyTo: { Address: string }[] | null;
    Text: string;
  };
  return {
    subject: message.Subject,
    replyTo: (message.ReplyTo ?? []).map((r) => r.Address),
    text: message.Text,
  };
}

/** How many emails the local mail catcher holds for this address. */
export async function emailsTo(request: APIRequestContext, email: string): Promise<number> {
  const query = encodeURIComponent(`to:"${email}"`);
  const search = (await (
    await request.get(`${mailpitUrl}/api/v1/search?query=${query}`)
  ).json()) as { messages: unknown[] };
  return search.messages.length;
}

/*
 * Role queries match only what is visible. If the streamed HTML arrives after the
 * browser has rendered a page itself, React can leave the server's copy in the DOM
 * inside a hidden <div>; label and text queries would find both.
 */
export const emailField = (page: Page) => page.getByRole("textbox", { name: "Email", exact: true });
export const codeField = (page: Page) =>
  page.getByRole("textbox", { name: "6-digit code", exact: true });

/** The admin sign-in, through the real email-code flow, on whatever admin page is open. */
export async function signInToAdmin(page: Page, email: string): Promise<void> {
  await emailField(page).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const code = await signInCodeFor(page.request, email);
  // A complete code signs in by itself (no click), so wait for the sign-in screen to go.
  await codeField(page).fill(code);
  await expect(codeField(page)).toHaveCount(0, { timeout: 15_000 });
}

/** The access token in this browser's Supabase session cookie (@supabase/ssr format). */
export async function accessToken(context: BrowserContext): Promise<string> {
  const cookies = (await context.cookies()).filter((c) =>
    /^sb-.+-auth-token(\.\d+)?$/.test(c.name),
  );
  const ordered = cookies.sort((a, b) => {
    const n = (name: string) => Number(name.match(/\.(\d+)$/)?.[1] ?? -1);
    return n(a.name) - n(b.name);
  });
  const raw = decodeURIComponent(ordered.map((c) => c.value).join(""));
  const json = raw.startsWith("base64-")
    ? Buffer.from(raw.slice("base64-".length), "base64url").toString("utf8")
    : raw;
  const session = JSON.parse(json) as { access_token?: string };
  if (!session.access_token) throw new Error("No Supabase session in this browser");
  return session.access_token;
}

/** A GET to the Supabase REST API as the person whose token this is. */
export async function restAs(request: APIRequestContext, token: string, path: string) {
  return request.get(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
  });
}

/** A PATCH through the REST API, as the person whose token this is. */
export async function patchAs(
  request: APIRequestContext,
  token: string,
  path: string,
  data: Record<string, unknown>,
) {
  return request.patch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${token}`,
      Prefer: "return=representation",
    },
    data,
  });
}

/** A POST to a database function through the REST API, as the person whose token this is. */
export async function rpcAs(
  request: APIRequestContext,
  token: string,
  fn: string,
  args: Record<string, unknown> = {},
) {
  return request.post(`${supabaseUrl}/rest/v1/rpc/${fn}`, {
    headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
    data: args,
  });
}

/** What the applicant's own status says (applications.status). */
export async function applicantStatus(applicationId: string): Promise<string> {
  const { data, error } = await service()
    .from("applications")
    .select("status")
    .eq("id", applicationId)
    .single();
  if (error) throw error;
  return data.status;
}

/** A submitted review, as if a teammate had sent it. */
export async function createReview(
  applicationId: string,
  reviewerId: string,
  scores: [number, number, number],
  notes = "Test review.",
): Promise<void> {
  const { error } = await service().from("application_reviews").insert({
    application_id: applicationId,
    reviewer_id: reviewerId,
    founder: scores[0],
    business: scores[1],
    fit: scores[2],
    recommendation: "accept",
    notes,
    submitted_at: new Date().toISOString(),
  });
  if (error) throw error;
}

/** An AI Score, as `pnpm ai-scores` would load it. Every rating is `rating`, 0 to 4. */
export async function createAiScore(
  applicationId: string,
  rating: number,
  reasons: { why: string; ask?: string; verify?: string; answersVersion?: string },
): Promise<void> {
  const { error } = await service()
    .from("application_ai_scores")
    .insert({
      application_id: applicationId,
      proof: rating,
      founder: rating,
      offer: rating,
      fit: rating,
      growth: rating,
      confidence: "medium",
      why: reasons.why,
      ask: reasons.ask ?? null,
      verify: reasons.verify ?? null,
      answers_version: reasons.answersVersion ?? new Date().toISOString(),
    });
  if (error) throw error;
}

/** Sets a decision directly, as a lead would. */
export async function setDecision(
  applicationId: string,
  status:
    | "in_review"
    | "interview"
    | "shortlisted"
    | "accepted"
    | "waitlisted"
    | "declined"
    | "duplicate",
  duplicateOf?: string,
) {
  const { error } = await service()
    .from("application_decisions")
    .upsert({ application_id: applicationId, status, duplicate_of: duplicateOf ?? null });
  if (error) throw error;
}

/**
 * Declines every sent application of this type that has no decision yet, so a
 * release is not blocked by applications other tests left behind.
 */
export async function decideTheRest(type: "local" | "residency") {
  const db = service();
  const { data, error } = await db
    .from("applications")
    .select(
      "id, application_decisions!application_decisions_application_id_fkey(status, released_at)",
    )
    .eq("type", type)
    .neq("status", "draft");
  if (error) throw error;
  const open = data.filter((a) => {
    // One decision per application; the untyped client returns it as a list.
    const list = a.application_decisions as unknown as
      { status: string }[] | { status: string } | null;
    const d = Array.isArray(list) ? list[0] : list;
    return !d || ["in_review", "interview", "shortlisted"].includes(d.status);
  });
  for (const a of open) await setDecision(a.id, "declined");
}

/** The queued result email for an application (the test sets up a failure with it). */
export async function resultEmail(applicationId: string) {
  const { data, error } = await service()
    .from("result_emails")
    .select("state, to_email, attempts")
    .eq("application_id", applicationId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function setResultEmailAddress(applicationId: string, email: string) {
  const { error } = await service()
    .from("result_emails")
    .update({ to_email: email })
    .eq("application_id", applicationId);
  if (error) throw error;
}

/** Gives every other refused test address a deliverable one (leftovers from stopped runs). */
export async function repairRefusedResultEmails(except: string) {
  const { error } = await service()
    .from("result_emails")
    .update({ to_email: `leftover-${Date.now()}@rasta.test` })
    .eq("to_email", "not-an-email")
    .neq("application_id", except);
  if (error) throw error;
}
