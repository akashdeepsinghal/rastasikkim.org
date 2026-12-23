"use server";

import { z } from "zod";

import { factText } from "@/content/facts";
import { findByPhone } from "@/lib/admin/applications";
import { phoneQuery } from "@/lib/admin/checks";
import { remindersOff } from "@/lib/admin/deadline";
import { requestOrigin } from "@/lib/auth/origin";
import { AdminAccessError, requireLead, requireTeamMember } from "@/lib/auth/team";
import { sendEmail } from "@/lib/email/send";
import { applicationReminderEmail } from "@/lib/email/templates/application-reminder";
import type { Answers } from "@/lib/forms/engine";
import { formPath } from "@/lib/forms/registry";
import { createClient } from "@/lib/supabase/server";

/*
 * Actions on the applications list: lead-only, except searching by phone number. Each
 * checks the caller on the server, and row-level security checks again in the database.
 */

type Failure = { ok: false; message: string };

async function asLead(): Promise<Failure | null> {
  try {
    await requireLead();
    return null;
  } catch (error) {
    if (error instanceof AdminAccessError)
      return { ok: false, message: "Only RASTA leads can do this." };
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Searching by phone number
// ---------------------------------------------------------------------------

export type PhoneSearchResult = { ok: true; ids: string[] } | Failure;

/**
 * Which applications have this phone number, or part of one. The numbers stay on the
 * server, and the search text comes in the request body, so it is not in any URL log.
 */
export async function searchByPhone(input: unknown): Promise<PhoneSearchResult> {
  const failed = { ok: false, message: "We could not search phone numbers. Try again." } as const;
  try {
    const member = await requireTeamMember();
    const parsed = z.string().max(100).safeParse(input);
    const digits = parsed.success ? phoneQuery(parsed.data) : null;
    return { ok: true, ids: digits ? await findByPhone(member, digits) : [] };
  } catch (error) {
    if (error instanceof AdminAccessError) return { ok: false, message: error.message };
    return failed;
  }
}

// ---------------------------------------------------------------------------
// Decisions (Move to interview, Waitlist, and their undo)
// ---------------------------------------------------------------------------

const decisionSchema = z.enum(["in_review", "interview", "accepted", "waitlisted", "declined"]);
const changesSchema = z
  .array(z.object({ id: z.uuid(), status: decisionSchema }))
  .min(1)
  .max(500);

export type DecisionChange = z.infer<typeof changesSchema>[number];
export type DecisionResult = { ok: true; previous: DecisionChange[] } | Failure;

/**
 * Sets decisions and returns what they were, so the list can offer Undo.
 * Applications marked as duplicates are left alone (they leave the queue).
 */
export async function setDecisions(input: unknown): Promise<DecisionResult> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = changesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose at least one application." };

  const supabase = await createClient();
  const ids = parsed.data.map((c) => c.id);
  const { data: before, error } = await supabase
    .from("application_decisions")
    .select("application_id, status")
    .in("application_id", ids);
  if (error) return { ok: false, message: "We could not change those decisions. Try again." };

  const current = new Map(before.map((b) => [b.application_id, b.status]));
  const changes = parsed.data.filter((c) => current.get(c.id) !== "duplicate");
  if (changes.length === 0) return { ok: true, previous: [] };

  const { error: saveError } = await supabase.from("application_decisions").upsert(
    changes.map((c) => ({ application_id: c.id, status: c.status, duplicate_of: null })),
    { onConflict: "application_id" },
  );
  if (saveError) {
    return {
      ok: false,
      message:
        saveError.code === "42501"
          ? "Results have been released, so these decisions are locked."
          : "We could not change those decisions. Try again.",
    };
  }
  return {
    ok: true,
    previous: changes.map((c) => ({
      id: c.id,
      status: (current.get(c.id) ?? "in_review") as DecisionChange["status"],
    })),
  };
}

// ---------------------------------------------------------------------------
// Assigning reviewers, and its undo
// ---------------------------------------------------------------------------

const assignSchema = z.object({
  applicationIds: z.array(z.uuid()).min(1).max(500),
  reviewerIds: z.array(z.uuid()).min(1).max(10),
});

export type AssignResult = { ok: true; added: string[] } | Failure;

/** Assigns each person to each application. Existing assignments, and anyone who stepped aside, are skipped. */
export async function assignReviewers(input: unknown): Promise<AssignResult> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = assignSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose at least one person." };

  const supabase = await createClient();
  const rows = parsed.data.applicationIds.flatMap((application_id) =>
    parsed.data.reviewerIds.map((reviewer_id) => ({ application_id, reviewer_id })),
  );
  const { data, error } = await supabase
    .from("review_assignments")
    .upsert(rows, { onConflict: "application_id,reviewer_id", ignoreDuplicates: true })
    .select("id");
  if (error) return { ok: false, message: "We could not assign reviewers. Try again." };
  return { ok: true, added: data.map((r) => r.id) };
}

/** Undo for assignReviewers: removes the assignments it just made. */
export async function removeAssignments(input: unknown): Promise<{ ok: true } | Failure> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = z.array(z.uuid()).min(1).max(5000).safeParse(input);
  if (!parsed.success) return { ok: false, message: "Nothing to undo." };
  const supabase = await createClient();
  const { error } = await supabase.from("review_assignments").delete().in("id", parsed.data);
  if (error) return { ok: false, message: "We could not undo that. Try again." };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Reminders for drafts
// ---------------------------------------------------------------------------

export type ReminderResult = { ok: true } | Failure;

/** Emails one founder who has not sent their application. Once a day, until applications close. */
export async function sendReminder(applicationId: unknown): Promise<ReminderResult> {
  const denied = await asLead();
  if (denied) return denied;
  if (!z.uuid().safeParse(applicationId).success) return { ok: false, message: "Nothing to send." };
  const off = remindersOff();
  if (off) return { ok: false, message: off };

  const supabase = await createClient();
  const { data: draft, error } = await supabase
    .from("applications")
    .select("id, answers")
    .eq("id", applicationId as string)
    .eq("type", "local")
    .eq("status", "draft")
    .maybeSingle();
  if (error) return { ok: false, message: "We could not send the reminder. Try again." };
  if (!draft) return { ok: false, message: "This application has been sent or removed." };
  const you = ((draft.answers ?? {}) as Answers).you;
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "") || null;
  const email = text(you?.email);
  if (!email) return { ok: false, message: "This founder has not given an email address." };

  // Claim today's reminder first, so two leads cannot both send one.
  const { data: reminder, error: claimError } = await supabase
    .from("application_reminders")
    .insert({ application_id: draft.id })
    .select("id")
    .single();
  if (claimError) {
    return {
      ok: false,
      message:
        claimError.code === "23505"
          ? "A reminder already went to this founder today."
          : "We could not send the reminder. Try again.",
    };
  }

  const { sent } = await sendEmail(
    applicationReminderEmail({
      to: email,
      name: text(you?.fullName),
      applyUrl: `${await requestOrigin()}${formPath("local")}`,
      deadline: factText("applicationDeadline"),
    }),
  );
  if (!sent) {
    await supabase.from("application_reminders").delete().eq("id", reminder.id);
    return { ok: false, message: "The email did not send. Try again in a moment." };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Applied twice: keep one, mark the other as a duplicate (and undo)
// ---------------------------------------------------------------------------

const keepSchema = z
  .object({ keep: z.uuid(), duplicate: z.uuid() })
  .refine((v) => v.keep !== v.duplicate);

export type KeepResult = { ok: true; previous: DecisionChange["status"] } | Failure;

/**
 * Keeps one application and marks the founder's other one as its duplicate: it
 * leaves the queue, needs no decision, keeps its data, and can be undone.
 */
export async function keepApplication(input: unknown): Promise<KeepResult> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = keepSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose which application to keep." };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("application_decisions")
    .select("status")
    .eq("application_id", parsed.data.duplicate)
    .maybeSingle();
  const previous = (current?.status ?? "in_review") as string;
  const { error } = await supabase.from("application_decisions").upsert(
    {
      application_id: parsed.data.duplicate,
      status: "duplicate",
      duplicate_of: parsed.data.keep,
    },
    { onConflict: "application_id" },
  );
  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? "Results have been released, so this can no longer change."
          : "We could not mark the other application. Try again.",
    };
  }
  return {
    ok: true,
    previous: (previous === "duplicate" ? "in_review" : previous) as DecisionChange["status"],
  };
}

const undoDuplicateSchema = z.object({ id: z.uuid(), previous: decisionSchema });

/** Undo for keepApplication: the duplicate goes back to the decision it had. */
export async function undoDuplicate(input: unknown): Promise<{ ok: true } | Failure> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = undoDuplicateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Nothing to undo." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("application_decisions")
    .upsert(
      { application_id: parsed.data.id, status: parsed.data.previous, duplicate_of: null },
      { onConflict: "application_id" },
    );
  if (error) return { ok: false, message: "We could not undo that. Try again." };
  return { ok: true };
}
