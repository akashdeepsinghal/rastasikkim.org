import "server-only";

import { phoneMatches } from "@/lib/admin/checks";
import { loadAiSources } from "@/lib/admin/ai-scores";
import { buildDraftRows, buildListRows, type ListRow, type ListSource } from "@/lib/admin/list";
import type { TeamMember } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import type { Answers, ApplicationType } from "@/lib/forms/engine";
import { createClient } from "@/lib/supabase/server";

export type TeamOption = { id: string; name: string; isLead: boolean };

/** Leads only: whether results can go out, and how the last release went. */
export type ReleaseStatus = {
  /** Decisions not yet released, by outcome (In review and Interview block release). */
  unreleased: number;
  toRelease: { accepted: number; waitlisted: number; declined: number; duplicates: number };
  latest: null | {
    /** India time: "2 Jan 2027, 10:04 am" */
    releasedAt: string;
    releasedBy: string | null;
    sent: number;
    failed: number;
    /** Queued or being sent. */
    waiting: number;
    noEmail: number;
  };
};

export type ApplicationList = {
  rows: ListRow[];
  release: ReleaseStatus | null;
  /** Leads only; null for reviewers, who never receive drafts. */
  drafts: ListRow[] | null;
  team: TeamOption[];
  /** Leads only: the AI Scores could not be read, so none are shown. */
  aiFailed: boolean;
};

/**
 * Everything the list page needs, read as the signed-in team member, so the
 * database decides what they may see (scores stay hidden until they may see them).
 */
export async function loadApplicationList(
  member: TeamMember,
  type: ApplicationType,
): Promise<ApplicationList> {
  const supabase = await createClient();
  const [list, drafts, team, unreleased, latest, ai] = await Promise.all([
    supabase.rpc("admin_application_list", { p_type: type }),
    member.isLead
      ? supabase
          .from("applications")
          .select("id, created_at, answers, answers_updated_at, application_reminders(sent_on)")
          .eq("type", type)
          .eq("status", "draft")
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("profiles")
      .select("id, full_name, email, roles")
      .overlaps("roles", ["lead", "reviewer"])
      .order("full_name", { nullsFirst: false }),
    member.isLead
      ? supabase
          .from("application_decisions")
          .select("status, applications!application_decisions_application_id_fkey!inner(type)")
          .is("released_at", null)
          .eq("applications.type", type)
      : Promise.resolve({ data: [], error: null }),
    member.isLead
      ? supabase
          .from("result_batches")
          .select("released_at, released_by, result_emails(state)")
          .eq("programme", type)
          .order("released_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    type === "local" ? loadAiSources(member) : null,
  ]);
  if (list.error) throw list.error;
  if (drafts.error) throw drafts.error;
  if (team.error) throw team.error;
  if (unreleased.error) throw unreleased.error;
  if (latest.error) throw latest.error;

  const people = new Map((team.data ?? []).map((p) => [p.id, p.full_name?.trim() || p.email]));
  const states = (latest.data?.result_emails ?? []).map((e) => e.state);
  const release: ReleaseStatus | null = member.isLead
    ? {
        unreleased: (unreleased.data ?? []).length,
        toRelease: {
          accepted: (unreleased.data ?? []).filter((d) => d.status === "accepted").length,
          waitlisted: (unreleased.data ?? []).filter((d) => d.status === "waitlisted").length,
          declined: (unreleased.data ?? []).filter((d) => d.status === "declined").length,
          duplicates: (unreleased.data ?? []).filter((d) => d.status === "duplicate").length,
        },
        latest: latest.data
          ? {
              releasedAt: formatIndiaDateTime(latest.data.released_at),
              releasedBy: latest.data.released_by
                ? (people.get(latest.data.released_by) ?? null)
                : null,
              sent: states.filter((s) => s === "sent").length,
              failed: states.filter((s) => s === "failed").length,
              waiting: states.filter((s) => s === "pending" || s === "sending").length,
              noEmail: states.filter((s) => s === "no_email").length,
            }
          : null,
      }
    : null;

  return {
    rows: buildListRows(
      type,
      ((list.data ?? []) as ListSource[]).map((s) =>
        ai && ai !== "failed" ? { ...s, ai: ai.get(s.id) } : s,
      ),
    ),
    aiFailed: ai === "failed",
    release,
    drafts: member.isLead ? buildDraftRows(type, drafts.data ?? []) : null,
    team: (team.data ?? []).map((p) => ({
      id: p.id,
      name: p.full_name?.trim() || p.email || "Team member",
      isLead: p.roles.includes("lead"),
    })),
  };
}

/**
 * The local applications (and, for leads, drafts) whose phone number has these digits.
 * Only IDs leave the server. The residency form does not ask for a phone number.
 */
export async function findByPhone(member: TeamMember, digits: string): Promise<string[]> {
  const supabase = await createClient();
  const [list, drafts] = await Promise.all([
    supabase.rpc("admin_application_list", { p_type: "local" }).select("id, answers"),
    member.isLead
      ? supabase
          .from("applications")
          .select("id, answers")
          .eq("type", "local")
          .eq("status", "draft")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (list.error) throw list.error;
  if (drafts.error) throw drafts.error;
  return [...(list.data ?? []), ...(drafts.data ?? [])]
    .filter(({ answers }) => {
      const phone = ((answers ?? {}) as Answers).you?.phone;
      return typeof phone === "string" && phoneMatches(phone, digits);
    })
    .map(({ id }) => id);
}
