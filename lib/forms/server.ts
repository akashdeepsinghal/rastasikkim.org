import "server-only";

import { applicationsClosed } from "@/lib/admin/deadline";
import type { SessionUser } from "@/lib/auth/session";
import type { Answers, ApplicationType, Cofounder, Option } from "@/lib/forms/engine";
import { cohortProgramme } from "@/lib/forms/registry";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type ApplicationStatus = Database["public"]["Enums"]["application_status"];

export type ApplicationRecord = {
  id: string;
  type: ApplicationType;
  status: ApplicationStatus;
  answers: Answers;
  submittedAt: string | null;
  updatedAt: string;
};

type Supabase = Awaited<ReturnType<typeof createClient>>;

const columns = "id, type, status, answers, submitted_at, updated_at";

function toRecord(row: {
  id: string;
  type: ApplicationType;
  status: ApplicationStatus;
  answers: unknown;
  submitted_at: string | null;
  updated_at: string;
}): ApplicationRecord {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    answers: (row.answers ?? {}) as Answers,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
  };
}

/**
 * The person's latest application of this type, starting a draft if they have none.
 * Once applications close (applicationDeadline in content/facts.ts) nobody can start
 * one: this returns null, while drafts started in time still open and can be sent.
 * Pass `client` when the session was created in this request (an anonymous sign-in),
 * so the insert runs with that session.
 */
export async function getOrCreateApplication(
  user: SessionUser,
  type: ApplicationType,
  client?: Supabase,
): Promise<ApplicationRecord | null> {
  const supabase = client ?? (await createClient());
  const mine = () =>
    supabase.from("applications").select(columns).eq("applicant_id", user.id).eq("type", type);

  const found = await mine().order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (found.error) throw found.error;
  if (found.data) return toRecord(found.data);
  if (applicationsClosed()) return null;

  const created = await supabase.from("applications").insert({ type }).select(columns).single();
  if (created.data) return toRecord(created.data);

  // Two loads raced to create the draft (two tabs, or the page loading twice after
  // sign-in): the unique index kept one, so read it. The status filter matters: React
  // answers a repeat of the same request from memory while rendering a page, so asking
  // for the latest one again would return the empty result from before.
  const again = await mine().eq("status", "draft").maybeSingle();
  if (again.data) return toRecord(again.data);
  throw created.error ?? new Error("Could not start the application.");
}

/** Open cohorts for the programme, as form options. */
export async function openCohortOptions(type: ApplicationType): Promise<Option[]> {
  const programme = cohortProgramme(type);
  if (!programme) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cohorts")
    .select("id, name")
    .eq("status", "open")
    .eq("programme", programme)
    .order("starts_on", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data.map((c) => ({ value: c.id, label: c.name }));
}

/** Replaces the application's co-founder rows with the validated list. */
export async function syncCofounders(
  supabase: Supabase,
  applicationId: string,
  cofounders: readonly Cofounder[],
): Promise<void> {
  const removed = await supabase
    .from("application_cofounders")
    .delete()
    .eq("application_id", applicationId);
  if (removed.error) throw removed.error;
  if (cofounders.length === 0) return;
  const inserted = await supabase.from("application_cofounders").insert(
    cofounders.map((c, position) => ({
      application_id: applicationId,
      position,
      full_name: c.name.trim(),
      email: c.email.trim().toLowerCase(),
      linkedin_url: c.linkedin.trim() || null,
      role: c.role.trim() || null,
    })),
  );
  if (inserted.error) throw inserted.error;
}
