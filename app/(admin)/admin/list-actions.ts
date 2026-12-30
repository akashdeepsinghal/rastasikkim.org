"use server";

import { z } from "zod";

import { factText } from "@/content/facts";
import { findByPhone } from "@/lib/admin/applications";
import { MAX_SECTORS, SECTORS, SEGMENTS, tidy } from "@/lib/admin/categories";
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
 * Actions on the applications list: lead-only, except searching by phone number and
 * setting categories, which are for the whole team. Each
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
// Decisions (Move to interview, Shortlist, Waitlist, Decline, and their undo)
// ---------------------------------------------------------------------------

const decisionSchema = z.enum([
  "in_review",
  "interview",
  "shortlisted",
  "accepted",
  "waitlisted",
  "declined",
]);
const changesSchema = z
  .array(z.object({ id: z.uuid(), status: decisionSchema }))
  .min(1)
  .max(500);

export type DecisionChange = z.infer<typeof changesSchema>[number];
export type DecisionResult = { ok: true; previous: DecisionChange[] } | Failure;

/**
 * Sets decisions and returns what they were, so the list can offer Undo.
 * Applications marked as duplicates are left alone (they need no decision).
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
// Assigning: one team member per application, and its undo
// ---------------------------------------------------------------------------

const assigneesSchema = z
  .array(z.object({ id: z.uuid(), assigneeId: z.uuid().nullable() }))
  .min(1)
  .max(500);

export type AssigneeChange = z.infer<typeof assigneesSchema>[number];
/** `skipped`: applications left alone because that person stepped aside from them. */
export type AssignResult = { ok: true; previous: AssigneeChange[]; skipped: number } | Failure;

/**
 * Sets who looks after each application (null clears it), replacing whoever was
 * assigned. Returns what changed, as it was, so the page can offer Undo.
 */
export async function setAssignees(input: unknown): Promise<AssignResult> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = assigneesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose at least one application." };

  const failed = { ok: false, message: "We could not change who is assigned. Try again." } as const;
  const supabase = await createClient();
  const ids = parsed.data.map((c) => c.id);
  const [before, aside] = await Promise.all([
    supabase
      .from("application_assignees")
      .select("application_id, assignee_id")
      .in("application_id", ids),
    supabase
      .from("review_assignments")
      .select("application_id, reviewer_id")
      .in("application_id", ids)
      .not("stepped_aside_at", "is", null),
  ]);
  if (before.error || aside.error) return failed;

  const current = new Map(before.data.map((b) => [b.application_id, b.assignee_id]));
  const steppedAside = new Set(aside.data.map((a) => `${a.application_id} ${a.reviewer_id}`));
  const allowed = parsed.data.filter((c) => !steppedAside.has(`${c.id} ${c.assigneeId}`));
  const changes = allowed.filter((c) => (current.get(c.id) ?? null) !== c.assigneeId);

  const assign = changes.flatMap((c) =>
    c.assigneeId ? [{ application_id: c.id, assignee_id: c.assigneeId }] : [],
  );
  const clear = changes.filter((c) => !c.assigneeId).map((c) => c.id);
  if (assign.length > 0) {
    const { error } = await supabase
      .from("application_assignees")
      .upsert(assign, { onConflict: "application_id" });
    if (error) {
      return error.code === "42501"
        ? { ok: false, message: "That person can't be assigned any more. Reload the page." }
        : failed;
    }
  }
  if (clear.length > 0) {
    const { error } = await supabase
      .from("application_assignees")
      .delete()
      .in("application_id", clear);
    if (error) return failed;
  }
  return {
    ok: true,
    previous: changes.map((c) => ({ id: c.id, assigneeId: current.get(c.id) ?? null })),
    skipped: parsed.data.length - allowed.length,
  };
}

// ---------------------------------------------------------------------------
// Categories: what the business does, and who it sells to
// ---------------------------------------------------------------------------

const known = (options: readonly { value: string }[]) =>
  z.array(z.string().refine((v) => options.some((o) => o.value === v))).max(options.length);
const categoriesSchema = z.object({
  id: z.uuid(),
  sectors: known(SECTORS).max(MAX_SECTORS),
  segments: known(SEGMENTS),
});

export type CategoriesResult = { ok: true } | Failure;

/** Anyone on the team sorts a sent application. Empty lists mean not sorted. */
export async function setCategories(input: unknown): Promise<CategoriesResult> {
  try {
    await requireTeamMember();
  } catch (error) {
    if (error instanceof AdminAccessError) return { ok: false, message: error.message };
    throw error;
  }
  const parsed = categoriesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Choose from the list and try again." };
  const { id, sectors, segments } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("application_categories").upsert(
    {
      application_id: id,
      sectors: tidy(SECTORS, sectors),
      segments: tidy(SEGMENTS, segments),
    },
    { onConflict: "application_id" },
  );
  if (error) return { ok: false, message: "We could not save that. Try again." };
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
 * needs no review or decision, keeps its data, and can be undone.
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
