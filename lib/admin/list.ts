/*
 * The applications list: rows, tabs, filters and counts (docs/admin-handoff.md,
 * "Applications list"). Pure functions, shared by the server (which builds rows)
 * and the browser (which filters and sorts them), and tested with the sample data.
 *
 * Rows carry only what the list shows. Emails and phone numbers stay on the server:
 * they are used for the "Applied twice" check, then left out.
 */
import {
  checksFor,
  checkSummary,
  normaliseEmail,
  phoneKey,
  placeDistrict,
  type CheckKey,
  type PlaceStatus,
} from "@/lib/admin/checks";
import type { Answers, ApplicationType, Option } from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";

export type DecisionStatus =
  "in_review" | "interview" | "accepted" | "waitlisted" | "declined" | "duplicate";

export const decisionLabels: Record<DecisionStatus, string> = {
  in_review: "In review",
  interview: "Interview",
  accepted: "Accepted",
  waitlisted: "Waitlist",
  declined: "Declined",
  duplicate: "Duplicate",
};

/** One row of `admin_application_list` (the database function). */
export type ListSource = {
  id: string;
  created_at: string;
  submitted_at: string | null;
  answers: unknown;
  decision: DecisionStatus;
  duplicate_of: string | null;
  reviewer_ids: string[] | null;
  assigned_to_me: boolean;
  reviewed_by_me: boolean;
  reviews_done: number;
  score: number | string | null;
};

export type ListRow = {
  id: string;
  business: string | null;
  founder: string | null;
  place: string | null;
  placeStatus: PlaceStatus;
  building: string | null;
  stage: string | null;
  stageLabel: string | null;
  /** "Just me, over 5 years" */
  sizeAndAge: string | null;
  /** Help areas chosen, in form order. */
  areas: string[];
  /** "All five areas", "Sales, Funding" or "Not given" */
  helpLabel: string;
  /** "yes" only when both commitment answers are Yes. */
  commitment: "yes" | "unsure";
  checks: { key: CheckKey; label: string }[];
  /** "Applied twice, and 2 more" */
  checkSummary: string | null;
  decision: DecisionStatus;
  reviewsDone: number;
  reviewsOf: number;
  /** Active reviewers assigned (people who stepped aside do not count). */
  reviewers: number;
  /** Null when there are no reviews yet, or when this person may not see it yet. */
  score: number | null;
  assignedToMe: boolean;
  /** Assigned to me, In review, and I have not submitted my review. */
  needsMine: boolean;
  sentAt: string;
  /** "13 Dec", India time */
  sentLabel: string;
};

// ---------------------------------------------------------------------------
// Building rows
// ---------------------------------------------------------------------------

const sentDay = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Kolkata",
});

function str(answers: Answers, step: string, field: string): string | null {
  const value = answers[step]?.[field];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

function optionsFor(type: ApplicationType, field: string): readonly Option[] {
  for (const step of getForm(type).steps) {
    const found = step.fields.find((f) => f.name === field);
    if (found && "options" in found) return found.options;
  }
  return [];
}

function shortLabel(options: readonly Option[], value: string | null): string | null {
  if (!value) return null;
  const option = options.find((o) => o.value === value);
  return option ? (option.short ?? option.label) : value;
}

/** Help areas in the order the list's buttons show them. */
export const HELP_AREA_BUTTONS: readonly string[] = [
  "market-and-sales",
  "funding-readiness",
  "operations",
  "people-and-leadership",
  "finance-and-compliance",
];

export function helpAreaLabel(value: string): string {
  return optionsFor("local", "areas").find((o) => o.value === value)?.label ?? value;
}

/** Rows for the list, with checks. Pass every sent application of one type. */
export function buildListRows(type: ApplicationType, sources: readonly ListSource[]): ListRow[] {
  const answersOf = (s: ListSource) => (s.answers ?? {}) as Answers;
  // "Applied twice" compares with other sent applications, except ones already marked duplicates.
  const others = sources
    .filter((s) => s.decision !== "duplicate")
    .map((s) => ({
      id: s.id,
      email: normaliseEmail(str(answersOf(s), "you", "email") ?? ""),
      phone: phoneKey(str(answersOf(s), "you", "phone") ?? ""),
    }));

  const stageOptions = optionsFor(type, "stage");
  const areaOptions = optionsFor(type, "areas");

  return sources.map((s) => {
    const answers = answersOf(s);
    const local = type === "local";
    const founder = local ? str(answers, "you", "fullName") : str(answers, "founders", "fullName");
    const place = local
      ? str(answers, "you", "location")
      : [str(answers, "founders", "city"), str(answers, "founders", "country")]
          .filter(Boolean)
          .join(", ") || null;
    const stage = local ? str(answers, "business", "stage") : str(answers, "progress", "stage");
    const chosen = Array.isArray(answers.help?.areas) ? (answers.help.areas as unknown[]) : [];
    const areas = areaOptions.map((o) => o.value).filter((v) => chosen.includes(v));
    const checks = local ? checksFor({ id: s.id, answers }, { others }) : [];
    const sentAt = s.submitted_at ?? s.created_at;
    const reviewers = s.reviewer_ids ?? [];
    const score = s.score === null ? null : Number(s.score);

    return {
      id: s.id,
      business: local
        ? str(answers, "business", "businessName")
        : str(answers, "startup", "startupName"),
      founder,
      place,
      placeStatus: placeDistrict(place ?? "").status,
      building: local ? str(answers, "business", "building") : str(answers, "startup", "oneLiner"),
      stage,
      stageLabel: shortLabel(stageOptions, stage),
      sizeAndAge: local
        ? [
            shortLabel(optionsFor(type, "teamSize"), str(answers, "business", "teamSize")),
            shortLabel(optionsFor(type, "started"), str(answers, "business", "started")),
          ]
            .filter(Boolean)
            .join(", ") || null
        : null,
      areas,
      helpLabel:
        areas.length === 0
          ? "Not given"
          : areas.length === areaOptions.length
            ? "All five areas"
            : areas.map((v) => shortLabel(areaOptions, v)).join(", "),
      commitment:
        str(answers, "commitment", "hours") === "yes" &&
        str(answers, "commitment", "sessions") === "yes"
          ? "yes"
          : "unsure",
      checks: checks.map(({ key, label }) => ({ key, label })),
      checkSummary: checkSummary(checks),
      decision: s.decision,
      reviewsDone: s.reviews_done,
      reviewsOf: Math.max(reviewers.length, 2),
      reviewers: reviewers.length,
      score: score !== null && Number.isFinite(score) ? score : null,
      assignedToMe: s.assigned_to_me,
      needsMine: s.assigned_to_me && s.decision === "in_review" && !s.reviewed_by_me,
      sentAt,
      sentLabel: sentDay.format(new Date(sentAt)),
    };
  });
}

// ---------------------------------------------------------------------------
// Unfinished applications
// ---------------------------------------------------------------------------

/** One row of `admin_unfinished_applications`. */
export type UnfinishedSource = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  last_step: number;
  saved_at: string;
  reminded_today: boolean;
  last_reminded_at: string | null;
};

export type UnfinishedRow = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  /** 1-based; 0 when nothing is saved yet. */
  lastStep: number;
  /** Steps in the form, plus the review step. */
  totalSteps: number;
  stepName: string | null;
  savedLabel: string;
  remindedToday: boolean;
};

const savedTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export function buildUnfinishedRows(
  type: ApplicationType,
  sources: readonly UnfinishedSource[],
): UnfinishedRow[] {
  const steps = getForm(type).steps;
  return sources.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    phone: s.phone,
    lastStep: s.last_step,
    totalSteps: steps.length + 1,
    stepName: s.last_step > 0 ? (steps[s.last_step - 1]?.title ?? null) : null,
    savedLabel: savedTime.format(new Date(s.saved_at)),
    remindedToday: s.reminded_today,
  }));
}

// ---------------------------------------------------------------------------
// Tabs, filters and sorting
// ---------------------------------------------------------------------------

export const TABS = [
  { key: "mine", label: "My queue" },
  { key: "all", label: "All" },
  { key: "interview", label: "Interview" },
  { key: "accepted", label: "Accepted" },
  { key: "waitlisted", label: "Waitlist" },
  { key: "declined", label: "Declined" },
  { key: "unfinished", label: "Unfinished" },
] as const;

export type Tab = (typeof TABS)[number]["key"];

export type ListFilters = {
  tab: Tab;
  q: string;
  stage: string;
  place: "" | "home" | "outside" | "unclear";
  commitment: "" | "yes" | "unsure";
  check: "" | "some" | "none";
  area: string;
  sort: "old" | "new" | "score";
};

export const defaultFilters: ListFilters = {
  tab: "all",
  q: "",
  stage: "",
  place: "",
  commitment: "",
  check: "",
  area: "",
  sort: "old",
};

export function inTab(row: ListRow, tab: Tab): boolean {
  switch (tab) {
    case "mine":
      return row.needsMine;
    case "all":
      return true;
    case "unfinished":
      return false;
    default:
      return row.decision === tab;
  }
}

function matches(row: ListRow, f: ListFilters): boolean {
  const q = f.q.trim().toLowerCase();
  if (q && ![row.business, row.founder, row.place].join(" ").toLowerCase().includes(q))
    return false;
  if (f.stage && row.stage !== f.stage) return false;
  if (f.place) {
    const status = row.placeStatus === "blank" ? "unclear" : row.placeStatus;
    if (status !== f.place) return false;
  }
  if (f.commitment && row.commitment !== f.commitment) return false;
  if (f.check === "some" && row.checks.length === 0) return false;
  if (f.check === "none" && row.checks.length > 0) return false;
  return true;
}

/** The rows in a tab after every filter except the help area (the buttons count these). */
export function baseRows(rows: readonly ListRow[], f: ListFilters): ListRow[] {
  return rows.filter((r) => inTab(r, f.tab) && matches(r, f));
}

/** What the list shows: tab, filters, help area and sort. */
export function visibleRows(rows: readonly ListRow[], f: ListFilters): ListRow[] {
  const shown = baseRows(rows, f).filter((r) => !f.area || r.areas.includes(f.area));
  const time = (r: ListRow) => Date.parse(r.sentAt);
  return shown.sort((a, b) => {
    if (f.sort === "new") return time(b) - time(a);
    if (f.sort === "score") {
      // No score (none yet, or hidden from you) sorts last, so order never hints at it.
      if (a.score === null && b.score === null) return time(a) - time(b);
      if (a.score === null) return 1;
      if (b.score === null) return -1;
      return b.score - a.score || time(a) - time(b);
    }
    return time(a) - time(b);
  });
}

export function tabCounts(rows: readonly ListRow[], unfinished: number): Record<Tab, number> {
  const counts = Object.fromEntries(TABS.map((t) => [t.key, 0])) as Record<Tab, number>;
  for (const row of rows) {
    for (const t of TABS) if (inTab(row, t.key)) counts[t.key] += 1;
  }
  counts.unfinished = unfinished;
  return counts;
}

/** Live counts for the help-area buttons: the current tab and filters, every area. */
export function areaCounts(rows: readonly ListRow[], f: ListFilters): Record<string, number> {
  const base = baseRows(rows, f);
  return Object.fromEntries(
    HELP_AREA_BUTTONS.map((area) => [area, base.filter((r) => r.areas.includes(area)).length]),
  );
}

/** Accepted and Interview, for the places bar. */
export function placesTaken(rows: readonly ListRow[]): { accepted: number; interview: number } {
  return {
    accepted: rows.filter((r) => r.decision === "accepted").length,
    interview: rows.filter((r) => r.decision === "interview").length,
  };
}
