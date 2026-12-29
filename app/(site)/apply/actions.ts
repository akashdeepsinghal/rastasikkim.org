"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { factText, isTbc } from "@/content/facts";
import { applicationsClosed } from "@/lib/admin/deadline";
import { requestOrigin } from "@/lib/auth/origin";
import { getUser } from "@/lib/auth/session";
import { sendEmail, type Email } from "@/lib/email/send";
import { applicationReceivedEmail } from "@/lib/email/templates/application-received";
import { newApplicationAlertEmail } from "@/lib/email/templates/new-application-alert";
import {
  draftStepSchema,
  findStep,
  validateApplication,
  type Answers,
  type Cofounder,
  type FormDefinition,
  type Issue,
} from "@/lib/forms/engine";
import { formContext, formPath, getForm, isOpenForm } from "@/lib/forms/registry";
import { getOrCreateApplication, openCohortOptions, syncCofounders } from "@/lib/forms/server";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export type StartResult =
  | { ok: true; applicationId: string }
  | { ok: false; reason: "closed" | "locked" | "invalid" | "error" };

export type SaveResult =
  | { ok: true; savedAt: string }
  | { ok: false; reason: "signed-out" | "locked" | "invalid" | "error" };

export type SubmitResult =
  | { ok: false; reason: "signed-out" | "locked" | "error" }
  | { ok: false; reason: "incomplete"; issues: Issue[] };

const saveInput = z.object({
  applicationId: z.uuid(),
  stepId: z.string().regex(/^[a-z][a-zA-Z0-9]{0,40}$/),
  values: z.record(z.string(), z.unknown()),
});

function cofounderField(form: FormDefinition) {
  for (const step of form.steps) {
    const field = step.fields.find((f) => f.kind === "cofounders");
    if (field) return { step, field };
  }
  return null;
}

/** The first email answer in the form: the address the applicant asked us to write to. */
function answerEmail(form: FormDefinition, answers: Answers): string | null {
  for (const step of form.steps) {
    for (const field of step.fields) {
      if (field.kind !== "email") continue;
      const value = answers[step.id]?.[field.name];
      if (typeof value === "string" && z.email().safeParse(value.trim()).success) {
        return value.trim();
      }
    }
  }
  return null;
}

/**
 * Starts an application without a sign-in wall. A signed-out visitor gets an
 * anonymous Supabase session (kept in this browser), so row-level security and
 * autosave work exactly as for signed-in applicants. Called on the first save,
 * not on page load, so visitors who only look create nothing. Refused once
 * applications have closed, unless this person already has a draft.
 */
export async function startApplication(type: unknown): Promise<StartResult> {
  const parsed = z.enum(["local", "residency", "host"]).safeParse(type);
  if (!parsed.success || !isOpenForm(parsed.data)) return { ok: false, reason: "invalid" };

  const supabase = await createClient();
  let user = await getUser();
  if (!user) {
    if (applicationsClosed()) return { ok: false, reason: "closed" };
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) return { ok: false, reason: "error" };
    user = { id: data.user.id, email: null, isAnonymous: true };
  }

  try {
    const app = await getOrCreateApplication(user, parsed.data, supabase);
    if (!app) return { ok: false, reason: "closed" };
    // Sent already: a form opened before sending (another tab, a page restored by
    // Back) must not attach to the sent application and write over its answers.
    if (app.status !== "draft") return { ok: false, reason: "locked" };
    return { ok: true, applicationId: app.id };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/**
 * Whether this person's application of this type has been sent. The form asks when
 * it appears (including when Back brings an old copy of the page) and when its tab
 * comes back into view, so it can say so at once instead of looking empty.
 * Reads only the caller's own application; signed out, the answer is false.
 */
export async function isApplicationSent(type: unknown): Promise<boolean> {
  const parsed = z.enum(["local", "residency", "host"]).safeParse(type);
  if (!parsed.success) return false;
  const user = await getUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("status")
    .eq("applicant_id", user.id)
    .eq("type", parsed.data)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return Boolean(data && data.status !== "draft");
}

/**
 * Autosave: stores one step's answers in a draft. Values only need the right shape
 * here (half-typed answers still save); the full checks run on submit. Once an
 * application is sent its answers are locked (the database refuses too).
 */
export async function saveStep(input: unknown): Promise<SaveResult> {
  const parsed = saveInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const { applicationId, stepId } = parsed.data;

  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const supabase = await createClient();
  const { data: app } = await supabase
    .from("applications")
    .select("id, type, status, consented_at")
    .eq("id", applicationId)
    .eq("applicant_id", user.id)
    .maybeSingle();
  if (!app) return { ok: false, reason: "error" };
  if (app.status !== "draft") return { ok: false, reason: "locked" };

  const form = getForm(app.type);
  const step = findStep(form, stepId);
  if (!step) return { ok: false, reason: "invalid" };
  const values = draftStepSchema(step).safeParse(parsed.data.values);
  if (!values.success) return { ok: false, reason: "invalid" };

  const { data: answers, error } = await supabase.rpc("save_application_step", {
    p_application_id: app.id,
    p_step: step.id,
    p_values: values.data as Json,
  });
  if (error) return { ok: false, reason: "error" };
  if (answers === null) return { ok: false, reason: "locked" };

  const promoted = form.promote(answers as Answers);
  const update: {
    applicant_name: string | null;
    organisation_name: string | null;
    phone: string | null;
    consented_at: string | null;
    cohort_id?: string | null;
  } = {
    applicant_name: promoted.applicant_name,
    organisation_name: promoted.organisation_name,
    phone: promoted.phone,
    // Consent can be withdrawn on a draft; once sent, the recorded consent stays.
    consented_at: promoted.consented ? (app.consented_at ?? new Date().toISOString()) : null,
  };
  if (step.fields.some((f) => f.kind === "cohort")) {
    const cohorts = await openCohortOptions(app.type);
    update.cohort_id = cohorts.some((c) => c.value === promoted.cohort_id)
      ? promoted.cohort_id
      : null;
  }
  const updated = await supabase
    .from("applications")
    .update(update)
    .eq("id", app.id)
    .eq("status", "draft");
  if (updated.error) return { ok: false, reason: "error" };

  return { ok: true, savedAt: new Date().toISOString() };
}

/** Checks every answer on the server, sends the application and emails a confirmation. */
export async function submitApplication(applicationId: string): Promise<SubmitResult> {
  if (!z.uuid().safeParse(applicationId).success) return { ok: false, reason: "error" };
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const supabase = await createClient();
  const { data: app } = await supabase
    .from("applications")
    .select("id, type, status, answers, consented_at")
    .eq("id", applicationId)
    .eq("applicant_id", user.id)
    .maybeSingle();
  if (!app) return { ok: false, reason: "error" };
  if (app.status === "submitted") redirect(`${formPath(app.type)}/submitted`);
  if (app.status !== "draft") return { ok: false, reason: "locked" };

  const form = getForm(app.type);
  const answers = (app.answers ?? {}) as Answers;
  const cohorts = await openCohortOptions(app.type);
  const ctx = formContext(cohorts);
  const issues = validateApplication(form, answers, ctx);
  if (issues.length > 0) return { ok: false, reason: "incomplete", issues };

  const cofounders = cofounderField(form);
  if (cofounders) {
    const list =
      (answers[cofounders.step.id]?.[cofounders.field.name] as Cofounder[] | undefined) ?? [];
    try {
      await syncCofounders(supabase, app.id, list);
    } catch {
      return { ok: false, reason: "error" };
    }
  }

  const promoted = form.promote(answers);
  const { data: sent, error } = await supabase
    .from("applications")
    .update({
      status: "submitted",
      consented_at: app.consented_at ?? new Date().toISOString(),
      applicant_name: promoted.applicant_name,
      organisation_name: promoted.organisation_name,
      phone: promoted.phone,
      cohort_id: cohorts.some((c) => c.value === promoted.cohort_id) ? promoted.cohort_id : null,
    })
    .eq("id", app.id)
    // Only a draft can be sent, so a double submit sends the emails once.
    .eq("status", "draft")
    .select("submitted_at");
  if (error) return { ok: false, reason: "error" };
  if (!sent || sent.length === 0) redirect(`${formPath(app.type)}/submitted`);

  // Write to the address they gave in the form; the sign-in email is the fallback.
  const applicantEmail = answerEmail(form, answers) ?? user.email;
  const team = factText("contactEmail");
  const emails: Email[] = [];

  if (applicantEmail) {
    const timeline =
      app.type === "local"
        ? `Selection results will be announced on ${factText("resultsDate")}`
        : factText("decisionTimeline");
    emails.push(
      applicationReceivedEmail({
        to: applicantEmail,
        type: app.type,
        name: promoted.applicant_name,
        statusUrl: `${await requestOrigin()}/apply/status`,
        sameBrowserOnly: user.isAnonymous,
        timeline: isTbc(timeline)
          ? null
          : app.type === "local"
            ? `${timeline}.`
            : `When you will hear back: ${timeline}.`,
      }),
    );
  }

  // Tell the team (the contact inbox in content/facts.ts) about every new application.
  if (!isTbc(team)) {
    emails.push(
      newApplicationAlertEmail({
        to: team,
        type: app.type,
        form,
        ctx,
        answers,
        applicationId: app.id,
        name: promoted.applicant_name,
        organisation: promoted.organisation_name,
        applicantEmail,
        submittedAt: new Date(sent[0]?.submitted_at ?? Date.now()),
      }),
    );
  }

  // sendEmail never throws, so one failed email cannot undo the submission.
  await Promise.all(emails.map(sendEmail));

  redirect(`${formPath(app.type)}/submitted`);
}
