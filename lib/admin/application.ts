import "server-only";

import { applicationSections, type SectionView } from "@/lib/admin/application-view";
import { checksFor, normaliseEmail, phoneKey, type Check } from "@/lib/admin/checks";
import { longAnswer } from "@/lib/admin/display";
import type { DecisionStatus } from "@/lib/admin/list";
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
  sentLabel: string | null;
  checks: Check[];
  sections: SectionView[];
  record: RecordRow[];
  twin: TwinView | null;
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
 * One sent application, read as the signed-in team member (row-level security
 * hides drafts). Null when it does not exist or is not theirs to see.
 */
export async function loadApplication(
  member: TeamMember,
  id: string,
): Promise<ApplicationDetail | null> {
  const supabase = await createClient();
  const { data: app, error } = await supabase
    .from("applications")
    .select(
      "id, type, answers, cohort_id, consented_at, submitted_at, created_at, answers_updated_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!app) return null;

  const type = app.type as ApplicationType;
  const answers = (app.answers ?? {}) as Answers;
  const local = type === "local";

  const [siblings, decisions, cohorts] = await Promise.all([
    supabase
      .from("applications")
      .select("id, answers, submitted_at")
      .eq("type", type)
      .neq("status", "draft"),
    supabase.from("application_decisions").select("application_id, status, duplicate_of"),
    openCohortOptions(type),
  ]);
  if (siblings.error) throw siblings.error;
  if (decisions.error) throw decisions.error;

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
  const checks = local ? checksFor({ id: app.id, answers }, { others }) : [];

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

  const editedAfter =
    app.submitted_at !== null && Date.parse(app.answers_updated_at) > Date.parse(app.submitted_at);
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
    sentLabel: app.submitted_at ? sentDay.format(new Date(app.submitted_at)) : null,
    checks,
    sections: applicationSections(type, answers, {
      ctx: formContext(cohorts),
      consentedAt: app.consented_at,
      isLead: member.isLead,
    }),
    record: [
      { label: "Started", value: formatIndiaDateTime(app.created_at) },
      {
        label: "Sent",
        value: app.submitted_at ? formatIndiaDateTime(app.submitted_at) : "Not sent",
      },
      {
        label: "Edited after sending",
        value: editedAfter ? formatIndiaDateTime(app.answers_updated_at) : "No",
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
  };
}
