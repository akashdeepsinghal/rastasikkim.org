import "server-only";

import { factText } from "@/content/facts";
import { categoryLine, noCategories, type Categories } from "@/lib/admin/categories";
import { loadAssignees, loadTeamOptions } from "@/lib/admin/assignees";
import {
  decisionLabels,
  nextToReview,
  type Assignee,
  type DecisionStatus,
  type ListSource,
  type TeamOption,
} from "@/lib/admin/list";
import {
  applicationScore,
  emptyReview,
  reviewScore,
  type Recommendation,
  type ReviewDraft,
} from "@/lib/admin/review";
import type { TeamMember } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import type { ApplicationType } from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";
import { createClient } from "@/lib/supabase/server";

export type TeamReview = ReviewDraft & {
  reviewerId: string;
  name: string;
  mine: boolean;
  score: number | null;
};

export type HistoryItem = { at: string; text: string };

export type ReviewPanelData = {
  applicationId: string;
  business: string | null;
  isLead: boolean;
  /** The one team member looking after it, or null. It limits nobody's review. */
  assignee: Assignee | null;
  /** Leads only: who it can be assigned to (not people who stepped aside). */
  team: TeamOption[] | null;
  /** You know this founder, so you neither review it nor read its reviews. */
  steppedAside: boolean;
  /** You may write or change a review: not stepped aside, not a duplicate, not released. */
  canReview: boolean;
  mine: ReviewDraft & { submitted: boolean; started: boolean };
  /** You are a lead, or have submitted your own review. */
  canSeeScores: boolean;
  /** Submitted reviews, counted even when you may not read them yet. */
  reviewsDone: number;
  /** Submitted reviews you may see, yours included. */
  reviews: TeamReview[];
  average: number | null;
  decision: { status: DecisionStatus; released: boolean };
  /** The next application nobody has reviewed yet, yours first. */
  nextId: string | null;
  places: { accepted: number; total: number };
  resultsDate: string;
  /** Leads only. */
  history: HistoryItem[] | null;
};

const asRecommendation = (v: string | null) => (v as Recommendation | null) ?? null;

export async function loadReviewPanel(
  member: TeamMember,
  type: ApplicationType,
  applicationId: string,
  business: string | null,
): Promise<ReviewPanelData> {
  const supabase = await createClient();
  const [aside, reviews, decision, list, audit, assignees, team] = await Promise.all([
    supabase
      .from("review_assignments")
      .select("reviewer_id")
      .eq("application_id", applicationId)
      .not("stepped_aside_at", "is", null),
    // Row-level security returns teammates' reviews only once you may see them.
    supabase
      .from("application_reviews")
      .select("reviewer_id, founder, business, fit, recommendation, notes, submitted_at")
      .eq("application_id", applicationId),
    supabase
      .from("application_decisions")
      .select("status, released_at")
      .eq("application_id", applicationId)
      .maybeSingle(),
    supabase.rpc("admin_application_list", { p_type: type }),
    member.isLead
      ? supabase
          .from("audit_log")
          .select("actor_id, action, before, after, created_at")
          .eq("application_id", applicationId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: null, error: null }),
    loadAssignees(member),
    member.isLead ? loadTeamOptions(member) : null,
  ]);
  for (const result of [aside, reviews, decision, list, audit]) {
    if (result.error) throw result.error;
  }

  const ids = new Set<string>();
  for (const r of reviews.data ?? []) if (r.reviewer_id) ids.add(r.reviewer_id);
  for (const h of audit.data ?? []) {
    if (h.actor_id) ids.add(h.actor_id);
    for (const row of [h.before, h.after]) {
      const who = row as { reviewer_id?: string; assignee_id?: string } | null;
      if (who?.reviewer_id) ids.add(who.reviewer_id);
      if (who?.assignee_id) ids.add(who.assignee_id);
    }
  }
  const { data: people } = ids.size
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", [...ids])
    : { data: [] };
  const nameOf = (id: string | null | undefined) => {
    const p = (people ?? []).find((x) => x.id === id);
    return p?.full_name?.trim() || p?.email || "A team member";
  };

  const asideIds = new Set((aside.data ?? []).map((a) => a.reviewer_id));
  const steppedAside = asideIds.has(member.id);
  const myRow = (reviews.data ?? []).find((r) => r.reviewer_id === member.id);
  const mine = {
    ...(myRow
      ? {
          founder: myRow.founder,
          business: myRow.business,
          fit: myRow.fit,
          recommendation: asRecommendation(myRow.recommendation),
          notes: myRow.notes ?? "",
        }
      : emptyReview),
    submitted: Boolean(myRow?.submitted_at),
    started: Boolean(myRow),
  };
  // The same rule as the database's private.can_see_scores.
  const canSeeScores = mine.submitted || (member.isLead && !steppedAside);

  const submitted: TeamReview[] = canSeeScores
    ? (reviews.data ?? [])
        .filter((r) => r.submitted_at)
        .map((r) => ({
          reviewerId: r.reviewer_id!,
          name: r.reviewer_id === member.id ? "You" : nameOf(r.reviewer_id),
          mine: r.reviewer_id === member.id,
          founder: r.founder,
          business: r.business,
          fit: r.fit,
          recommendation: asRecommendation(r.recommendation),
          notes: r.notes ?? "",
          score: reviewScore(r),
        }))
        .sort((a, b) => Number(b.mine) - Number(a.mine))
    : [];

  const rows = ((list.data ?? []) as ListSource[]).map((r) => ({
    ...r,
    assignee: assignees.get(r.id),
  }));
  const status = (decision.data?.status ?? "in_review") as DecisionStatus;
  const released = Boolean(decision.data?.released_at);

  return {
    applicationId,
    business,
    isLead: member.isLead,
    assignee: assignees.get(applicationId) ?? null,
    team: team?.filter((t) => !asideIds.has(t.id)) ?? null,
    steppedAside,
    canReview: !steppedAside && !released && status !== "duplicate",
    mine,
    canSeeScores,
    reviewsDone: rows.find((r) => r.id === applicationId)?.reviews_done ?? 0,
    reviews: submitted,
    average: applicationScore(submitted),
    decision: { status, released },
    nextId: nextToReview(rows, applicationId),
    places: {
      accepted: rows.filter((r) => r.decision === "accepted").length,
      total: Number.parseInt(factText("localFounderCount"), 10) || 60,
    },
    resultsDate: factText("resultsDate"),
    history: member.isLead
      ? (audit.data ?? []).map((h) => ({
          at: formatIndiaDateTime(h.created_at),
          text: describe(h, nameOf, (step, field) => fieldLabel(type, step, field)),
        }))
      : null,
  };
}

type AuditRow = { actor_id: string | null; action: string; before: unknown; after: unknown };

/** The question as the founder saw it, for "changed “Your email”". */
function fieldLabel(type: ApplicationType, step: string, field: string): string {
  return (
    getForm(type)
      .steps.find((s) => s.id === step)
      ?.fields.find((f) => f.name === field)?.label ?? `${step}.${field}`
  );
}

function steppedAsideLine(
  row: Record<string, string | null>,
  nameOf: (id: string | null | undefined) => string,
): string {
  const reason = row.stepped_aside_reason ? `: “${row.stepped_aside_reason}”` : "";
  return `${nameOf(row.reviewer_id)} stepped aside${reason}`;
}

/** One line of history, in plain words. */
function describe(
  h: AuditRow,
  nameOf: (id: string | null | undefined) => string,
  labelOf: (step: string, field: string) => string,
): string {
  const actor = h.actor_id ? nameOf(h.actor_id) : "The team";
  const after = (h.after ?? {}) as Record<string, string | null>;
  const before = (h.before ?? {}) as Record<string, string | null>;
  switch (h.action) {
    case "decision.insert":
    case "decision.update":
      if (!before.released_at && after.released_at)
        return `${actor} released the results: ${decisionLabels[after.status as DecisionStatus] ?? after.status}`;
      return after.status === "duplicate"
        ? `${actor} marked it as a duplicate`
        : before.status === "duplicate"
          ? `${actor} took off the duplicate mark`
          : `${actor} set the decision to ${decisionLabels[after.status as DecisionStatus] ?? after.status}`;
    case "assignee.set":
      return `${actor} assigned it to ${nameOf(after.assignee_id)}`;
    case "assignee.removed":
      return `${nameOf(before.assignee_id)} is no longer assigned`;
    case "categories.set": {
      const line = categoryLine({ ...noCategories, ...(h.after as Partial<Categories>) });
      return line ? `${actor} set the category: ${line}` : `${actor} cleared the category`;
    }
    // Reviewer assignments are from before 28 Dec 2026. Now a row only says who stepped aside.
    case "assignment.insert":
      return after.stepped_aside_at
        ? steppedAsideLine(after, nameOf)
        : `${actor} assigned ${nameOf(after.reviewer_id)}`;
    case "assignment.delete":
      return `${actor} removed ${nameOf(before.reviewer_id)} as a reviewer`;
    case "assignment.update":
      return after.stepped_aside_at
        ? steppedAsideLine(after, nameOf)
        : `${actor} changed an assignment`;
    case "review.submitted":
      return `${actor} submitted a review`;
    case "review.changed":
      return `${actor} changed their review`;
    case "review.removed":
      return `${actor} removed their review`;
    case "note.added":
      return `${actor} added a note`;
    case "note.deleted":
      return `${actor} deleted a note`;
    case "answer_edit.insert":
      return `${actor} changed the answer to “${labelOf(after.step ?? "", after.field ?? "")}”`;
    case "reminder.insert":
      return `${actor} sent a reminder`;
    case "result_email.sent":
      return "The result email was sent";
    case "result_email.failed":
      return "The result email did not send";
    case "result_email.no_email":
      return "No email address for the result: call them";
    default:
      return `${actor}: ${h.action}`;
  }
}
