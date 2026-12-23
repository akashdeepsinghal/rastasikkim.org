"use server";

import { z } from "zod";

import { applyChanges, checkChanges } from "@/lib/admin/answer-edits";
import { AdminAccessError, requireLead } from "@/lib/auth/team";
import type { Answers, ApplicationType } from "@/lib/forms/engine";
import { formContext, getForm } from "@/lib/forms/registry";
import { openCohortOptions } from "@/lib/forms/server";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

/*
 * A lead corrects answers on a sent application. The lead check runs here and again
 * in the database (admin_edit_answers), which also keeps each answer as sent.
 */

const inputSchema = z.object({
  applicationId: z.uuid(),
  /** The answers_updated_at the page was showing, so two leads cannot overwrite each other. */
  expected: z.string().min(1).max(40),
  changes: z
    .array(
      z.object({
        step: z.string().min(1).max(41),
        field: z.string().min(1).max(41),
        value: z.unknown(),
      }),
    )
    .min(1)
    .max(60),
});

export type EditResult =
  | { ok: true; changed: number; updatedAt: string }
  | { ok: false; message: string; errors?: Record<string, string> };

export async function editAnswers(input: unknown): Promise<EditResult> {
  try {
    await requireLead();
  } catch (error) {
    if (error instanceof AdminAccessError)
      return { ok: false, message: "Only RASTA leads can change answers." };
    throw error;
  }
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Nothing to save." };
  const { applicationId, expected } = parsed.data;

  const supabase = await createClient();
  const { data: app, error } = await supabase
    .from("applications")
    .select("type, answers, answers_updated_at")
    .eq("id", applicationId)
    .neq("status", "draft")
    .maybeSingle();
  if (error) return { ok: false, message: "Not saved. Check your connection and try again." };
  if (!app) return { ok: false, message: "This application could not be found." };

  const type = app.type as ApplicationType;
  const form = getForm(type);
  const answers = (app.answers ?? {}) as Answers;
  const cohorts = await openCohortOptions(type);
  const { changes, errors } = checkChanges(
    form,
    answers,
    parsed.data.changes,
    formContext(cohorts),
  );
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Check the answers marked below.", errors };
  }
  if (changes.length === 0) return { ok: true, changed: 0, updatedAt: app.answers_updated_at };

  const promoted = form.promote(applyChanges(answers, changes));
  const cohortChanged = changes.some(
    (c) =>
      form.steps.find((s) => s.id === c.step)?.fields.find((f) => f.name === c.field)?.kind ===
      "cohort",
  );
  const { data: updatedAt, error: saveError } = await supabase.rpc("admin_edit_answers", {
    p_application_id: applicationId,
    p_expected: expected,
    p_changes: changes as unknown as Json,
    p_promoted: {
      applicant_name: promoted.applicant_name,
      organisation_name: promoted.organisation_name,
      phone: promoted.phone,
      ...(cohortChanged
        ? {
            cohort_id: cohorts.some((c) => c.value === promoted.cohort_id)
              ? promoted.cohort_id
              : null,
          }
        : {}),
    },
  });
  if (saveError) {
    switch (saveError.code) {
      case "40001":
        return {
          ok: false,
          message:
            "Someone changed these answers while you were editing. Reload the page to see their change, then make yours.",
        };
      case "42501":
        return { ok: false, message: "Only RASTA leads can change answers." };
      case "P0002":
        return { ok: false, message: "This application could not be found." };
      default:
        return { ok: false, message: "Not saved. Check your connection and try again." };
    }
  }
  return { ok: true, changed: changes.length, updatedAt: updatedAt ?? app.answers_updated_at };
}
