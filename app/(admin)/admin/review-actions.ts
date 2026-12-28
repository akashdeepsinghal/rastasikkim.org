"use server";

import { z } from "zod";

import { AdminAccessError, requireTeamMember } from "@/lib/auth/team";
import { createClient } from "@/lib/supabase/server";

/*
 * Reviewing: drafts save as you go, then you submit. Row-level security decides
 * who may write (anyone on the team who has not stepped aside) and who may read a
 * review (its author, leads, then reviewers once they have submitted their own).
 */

type Failure = { ok: false; message: string };

async function asTeam(): Promise<{ id: string } | Failure> {
  try {
    return await requireTeamMember();
  } catch (error) {
    if (error instanceof AdminAccessError)
      return { ok: false, message: "This is for the RASTA review team." };
    throw error;
  }
}

const score = z.number().int().min(1).max(4);
const recommendation = z.enum(["accept", "interview", "decline"]);

const draftSchema = z.object({
  applicationId: z.uuid(),
  founder: score.nullable(),
  business: score.nullable(),
  fit: score.nullable(),
  recommendation: recommendation.nullable(),
  notes: z.string().max(10_000),
});

const submitSchema = z.object({
  applicationId: z.uuid(),
  founder: score,
  business: score,
  fit: score,
  recommendation,
  notes: z.string().trim().min(1, "Add a line about why.").max(10_000),
});

export type ReviewResult = { ok: true; savedAt: string } | Failure;

/** Autosave for a review not yet submitted. A submitted review changes only through submitReview. */
export async function saveReviewDraft(input: unknown): Promise<ReviewResult> {
  const me = await asTeam();
  if ("ok" in me) return me;
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That could not be saved." };
  const { applicationId, ...values } = parsed.data;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("application_reviews")
    .select("submitted_at")
    .eq("application_id", applicationId)
    .eq("reviewer_id", me.id)
    .maybeSingle();
  if (existing?.submitted_at) return { ok: false, message: "Your review is already submitted." };

  const { error } = await supabase
    .from("application_reviews")
    .upsert(
      { application_id: applicationId, reviewer_id: me.id, ...values },
      { onConflict: "application_id,reviewer_id" },
    );
  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? "You can't review this application: you stepped aside, or results have been released."
          : "Not saved. Check your connection.",
    };
  }
  return { ok: true, savedAt: new Date().toISOString() };
}

/** Submits (or, after submitting, changes) your review. All five answers are required. */
export async function submitReview(input: unknown): Promise<ReviewResult> {
  const me = await asTeam();
  if ("ok" in me) return me;
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Give all three scores, a recommendation and a note." };
  }
  const { applicationId, ...values } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("application_reviews").upsert(
    {
      application_id: applicationId,
      reviewer_id: me.id,
      ...values,
      // The database sets the real time.
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "application_id,reviewer_id" },
  );
  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? "You can't review this application: you stepped aside, or results have been released."
          : "Your review was not submitted. Try again.",
    };
  }
  return { ok: true, savedAt: new Date().toISOString() };
}

const stepAsideSchema = z.object({
  applicationId: z.uuid(),
  reason: z.string().trim().min(1, "Say briefly why.").max(500),
});

/**
 * "I know this founder": you will not review this application, and leads see why.
 * Only before submitting a review, and it cannot be taken back.
 */
export async function stepAside(input: unknown): Promise<{ ok: true } | Failure> {
  const me = await asTeam();
  if ("ok" in me) return me;
  const parsed = stepAsideSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Say briefly why." };

  const supabase = await createClient();
  const aside = {
    stepped_aside_at: new Date().toISOString(),
    stepped_aside_reason: parsed.data.reason,
  };
  // Someone assigned before reviews were open to everyone already has a row.
  const { data: updated, error: updateError } = await supabase
    .from("review_assignments")
    .update(aside)
    .eq("application_id", parsed.data.applicationId)
    .eq("reviewer_id", me.id)
    .is("stepped_aside_at", null)
    .select("id");
  const failed =
    updateError ??
    (updated.length > 0
      ? null
      : (
          await supabase.from("review_assignments").insert({
            application_id: parsed.data.applicationId,
            reviewer_id: me.id,
            ...aside,
          })
        ).error);
  if (failed) {
    return { ok: false, message: "You can step aside only before you submit a review." };
  }
  // A draft review would otherwise sit there; it no longer counts.
  await supabase
    .from("application_reviews")
    .delete()
    .eq("application_id", parsed.data.applicationId)
    .eq("reviewer_id", me.id)
    .is("submitted_at", null);
  return { ok: true };
}
