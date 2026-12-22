import "server-only";

import { factText } from "@/content/facts";
import { decisionLabels, type DecisionStatus, type ListSource } from "@/lib/admin/list";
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
  /** Your assignment to this application. */
  assignment: "active" | "stepped-aside" | "none";
  mine: ReviewDraft & { submitted: boolean };
  /** You have submitted yours, or you are a lead not reviewing it. */
  canSeeScores: boolean;
  /** Submitted reviews you may see, yours included. */
  reviews: TeamReview[];
  average: number | null;
  waitingFor: string[];
  decision: { status: DecisionStatus; released: boolean };
  queue: {
    position: number | null;
    total: number;
    previousId: string | null;
    nextId: string | null;
  };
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
  const [assignments, reviews, decision, list, audit] = await Promise.all([
    supabase
      .from("review_assignments")
      .select("reviewer_id, stepped_aside_at, stepped_aside_reason")
      .eq("application_id", applicationId),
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
  ]);
  for (const result of [assignments, reviews, decision, list, audit]) {
    if (result.error) throw result.error;
  }

  const ids = new Set<string>();
  for (const a of assignments.data ?? []) ids.add(a.reviewer_id);
  for (const r of reviews.data ?? []) if (r.reviewer_id) ids.add(r.reviewer_id);
  for (const h of audit.data ?? []) {
    if (h.actor_id) ids.add(h.actor_id);
    const who = (h.after as { reviewer_id?: string } | null)?.reviewer_id;
    if (who) ids.add(who);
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

  const myAssignment = (assignments.data ?? []).find((a) => a.reviewer_id === member.id);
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
  };
  const canSeeScores = mine.submitted || (member.isLead && !myAssignment);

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
  const waitingFor = canSeeScores
    ? (assignments.data ?? [])
        .filter(
          (a) => !a.stepped_aside_at && !submitted.some((r) => r.reviewerId === a.reviewer_id),
        )
        .map((a) => (a.reviewer_id === member.id ? "you" : nameOf(a.reviewer_id)))
    : [];

  // Your queue: assigned to you, In review, not reviewed by you, oldest first.
  const rows = (list.data ?? []) as ListSource[];
  const queue = rows
    .filter((r) => r.assigned_to_me && r.decision === "in_review" && !r.reviewed_by_me)
    .sort(
      (a, b) =>
        Date.parse(a.submitted_at ?? a.created_at) - Date.parse(b.submitted_at ?? b.created_at),
    )
    .map((r) => r.id);
  const at = queue.indexOf(applicationId);

  return {
    applicationId,
    business,
    isLead: member.isLead,
    assignment: myAssignment
      ? myAssignment.stepped_aside_at
        ? "stepped-aside"
        : "active"
      : "none",
    mine,
    canSeeScores,
    reviews: submitted,
    average: applicationScore(submitted),
    waitingFor,
    decision: {
      status: (decision.data?.status ?? "in_review") as DecisionStatus,
      released: Boolean(decision.data?.released_at),
    },
    queue: {
      position: at >= 0 ? at + 1 : null,
      total: queue.length,
      previousId: at > 0 ? queue[at - 1]! : null,
      nextId: at >= 0 ? (queue[at + 1] ?? null) : (queue[0] ?? null),
    },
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
    case "assignment.insert":
      return `${actor} assigned ${nameOf(after.reviewer_id)}`;
    case "assignment.delete":
      return `${actor} removed ${nameOf(before.reviewer_id)} as a reviewer`;
    case "assignment.update":
      return after.stepped_aside_at
        ? `${nameOf(after.reviewer_id)} stepped aside${after.stepped_aside_reason ? `: “${after.stepped_aside_reason}”` : ""}`
        : `${actor} changed an assignment`;
    case "review.submitted":
      return `${actor} submitted a review`;
    case "review.changed":
      return `${actor} changed their review`;
    case "review.removed":
      return `${actor} removed their review`;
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
