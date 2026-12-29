import "server-only";

import { loadAiDetail, type AiDetail } from "@/lib/admin/ai-scores";
import {
  applicationSections,
  type AnswerEditRow,
  type SectionView,
} from "@/lib/admin/application-view";
import { noCategories, type Categories } from "@/lib/admin/categories";
import { loadCategories } from "@/lib/admin/category-data";
import { checksFor, normaliseEmail, phoneKey, type Check } from "@/lib/admin/checks";
import { longAnswer } from "@/lib/admin/display";
import { draftProgress, type DecisionStatus, type DraftProgress } from "@/lib/admin/list";
import type { TeamMember } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import { displayValue, type Answers, type ApplicationType } from "@/lib/forms/engine";
import { formContext, getForm } from "@/lib/forms/registry";
import { openCohortOptions } from "@/lib/forms/server";
import { createClient } from "@/lib/supabase/server";

export type RecordRow = { label: string; value: string; warn?: boolean; copy?: string };

/** The other application from the same founder, for comparing side by side. */
export type TwinView = {
  id: string;
  business: string | null;
  decision: DecisionStatus;
  rows: { label: string; value: string | null }[];
  /** "kept-here": the other was marked a duplicate of this one. "kept-there": the reverse. */
  marked: "kept-here" | "kept-there" | null;
};

export type ApplicationDetail = {
  id: string;
  type: ApplicationType;
  business: string | null;
  founder: string | null;
  place: string | null;
  decision: DecisionStatus;
  /** Set while the founder has not sent it: read-only, with nothing to review yet. */
  draft: DraftProgress | null;
  sentLabel: string | null;
  checks: Check[];
  sections: SectionView[];
  /** When the answers last changed: a lead's edit must start from this version. */
  answersUpdatedAt: string;
  record: RecordRow[];
  twin: TwinView | null;
  /** Leads only, for sent local applications that are not duplicates. */
  ai: AiDetail | null;
  /** For sent local applications that are not duplicates; the residency form asks for a sector. */
  categories: Categories | null;
};

function str(answers: Answers, step: string, field: string): string | null {
  const value = answers[step]?.[field];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

const sentDay = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});

/**
 * One application, read as the signed-in team member (row-level security shows
 * drafts to leads only). Null when it does not exist or is not theirs to see.
 */
export async function loadApplication(
  member: TeamMember,
  id: string,
): Promise<ApplicationDetail | null> {
  const supabase = await createClient();
  const { data: app, error } = await supabase
    .from("applications")
    .select(
      "id, type, status, answers, cohort_id, consented_at, submitted_at, created_at, answers_updated_at, application_reminders(sent_on)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!app) return null;

  const type = app.type as ApplicationType;
  const answers = (app.answers ?? {}) as Answers;
  const local = type === "local";
  const draft = app.status === "draft" ? draftProgress(type, app) : null;

  const [siblings, decisions, cohorts, edits] = await Promise.all([
    supabase
      .from("applications")
      .select("id, answers, submitted_at")
      .eq("type", type)
      .neq("status", "draft"),
    supabase.from("application_decisions").select("application_id, status, duplicate_of"),
    openCohortOptions(type),
    // Row-level security leaves out edits to private fields for reviewers.
    supabase
      .from("application_answer_edits")
      .select("step, field, before, edited_by, edited_at")
      .eq("application_id", app.id)
      .order("edited_at")
      .order("id"),
  ]);
  if (siblings.error) throw siblings.error;
  if (decisions.error) throw decisions.error;
  if (edits.error) throw edits.error;

  const editorIds = [...new Set(edits.data.map((e) => e.edited_by).filter((id) => id !== null))];
  const { data: editors } = editorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", editorIds)
    : { data: [] };
  const editRows: AnswerEditRow[] = edits.data.map((e) => {
    const p = (editors ?? []).find((x) => x.id === e.edited_by);
    return {
      step: e.step,
      field: e.field,
      before: e.before,
      by: e.edited_by === member.id ? "you" : p?.full_name?.trim() || p?.email || "a team member",
      at: formatIndiaDateTime(e.edited_at),
    };
  });

  const decisionOf = new Map(decisions.data.map((d) => [d.application_id, d]));
  const decision = (decisionOf.get(app.id)?.status ?? "in_review") as DecisionStatus;
  const others = siblings.data
    .filter((s) => decisionOf.get(s.id)?.status !== "duplicate")
    .map((s) => {
      const a = (s.answers ?? {}) as Answers;
      return {
        id: s.id,
        email: normaliseEmail(str(a, "you", "email") ?? ""),
        phone: phoneKey(str(a, "you", "phone") ?? ""),
      };
    });
  // A draft is still being written, so blanks and unsure answers are not worth checking yet.
  const checks = local && !draft ? checksFor({ id: app.id, answers }, { others }) : [];

  // The other application: an "Applied twice" match, or one already marked as a duplicate.
  const keptHere = decisions.data.find((d) => d.duplicate_of === app.id)?.application_id;
  const keptThere = decisionOf.get(app.id)?.duplicate_of ?? undefined;
  const twinId = keptHere ?? keptThere ?? checks.find((c) => c.key === "twice")?.others?.[0];
  const twinRow = twinId ? siblings.data.find((s) => s.id === twinId) : undefined;

  let twin: TwinView | null = null;
  if (twinRow && local) {
    const a = (twinRow.answers ?? {}) as Answers;
    const field = (step: string, name: string) =>
      getForm(type)
        .steps.find((s) => s.id === step)
        ?.fields.find((f) => f.name === name);
    const row = (step: string, name: string) => {
      const f = field(step, name);
      if (!f) return null;
      const value = a[step]?.[name];
      // Long answers: the first 70 words is plenty for comparing.
      const long = f.kind === "longText" ? str(a, step, name) : null;
      const shown = long
        ? (longAnswer(long).preview ?? long)
        : displayValue(f, value, formContext(cohorts));
      return { label: f.label, value: shown };
    };
    twin = {
      id: twinRow.id,
      business: str(a, "business", "businessName"),
      decision: (decisionOf.get(twinRow.id)?.status ?? "in_review") as DecisionStatus,
      rows: [
        row("you", "fullName"),
        row("you", "location"),
        row("business", "businessName"),
        row("business", "stage"),
        row("business", "teamSize"),
        row("business", "building"),
        row("help", "challenge"),
        row("help", "goal"),
        row("help", "whyRasta"),
        {
          label: "Sent",
          value: twinRow.submitted_at ? formatIndiaDateTime(twinRow.submitted_at) : null,
        },
      ].filter((r): r is { label: string; value: string | null } => r !== null),
      marked: keptHere ? "kept-here" : keptThere ? "kept-there" : null,
    };
  }

  const ai =
    local && !draft && decision !== "duplicate"
      ? await loadAiDetail(member, {
          id: app.id,
          answers,
          answersUpdatedAt: app.answers_updated_at,
        })
      : null;

  const categories =
    local && !draft && decision !== "duplicate"
      ? ((await loadCategories(app.id)).get(app.id) ?? noCategories)
      : null;

  const editedAfter =
    app.submitted_at !== null && Date.parse(app.answers_updated_at) > Date.parse(app.submitted_at);
  // Since 18 Dec 2026 only leads change sent answers; their last change sets answers_updated_at.
  const lastTeamEdit = edits.data.at(-1)?.edited_at;
  const teamEditedLast =
    lastTeamEdit !== undefined &&
    Date.parse(lastTeamEdit) >= Date.parse(app.answers_updated_at) - 1000;
  const cohortName = app.cohort_id ? cohorts.find((c) => c.value === app.cohort_id)?.label : null;

  return {
    id: app.id,
    type,
    business: local
      ? str(answers, "business", "businessName")
      : str(answers, "startup", "startupName"),
    founder: local ? str(answers, "you", "fullName") : str(answers, "founders", "fullName"),
    place: local
      ? str(answers, "you", "location")
      : [str(answers, "founders", "city"), str(answers, "founders", "country")]
          .filter(Boolean)
          .join(", ") || null,
    decision,
    draft,
    sentLabel: app.submitted_at ? sentDay.format(new Date(app.submitted_at)) : null,
    checks,
    sections: applicationSections(type, answers, {
      ctx: formContext(cohorts),
      consentedAt: app.consented_at,
      isLead: member.isLead,
      canEdit: member.isLead && !draft,
      edits: editRows,
    }),
    answersUpdatedAt: app.answers_updated_at,
    record: [
      { label: "Started", value: formatIndiaDateTime(app.created_at) },
      {
        label: "Sent",
        value: app.submitted_at ? formatIndiaDateTime(app.submitted_at) : "Not sent",
      },
      draft
        ? { label: "Last saved", value: formatIndiaDateTime(app.answers_updated_at) }
        : {
            label: "Edited after sending",
            value: !editedAfter
              ? "No"
              : teamEditedLast
                ? `By the team, ${formatIndiaDateTime(app.answers_updated_at)}`
                : formatIndiaDateTime(app.answers_updated_at),
            warn: editedAfter,
          },
      { label: "Programme", value: local ? "Local founders" : "Rey residency" },
      {
        label: "Cohort",
        value: cohortName ?? (app.cohort_id ? "A closed cohort" : "Not assigned yet"),
      },
      { label: "Application ID", value: app.id.slice(0, 8), copy: app.id },
    ],
    twin,
    ai,
    categories,
  };
}
