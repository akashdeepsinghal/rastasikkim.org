/*
 * The applications list: rows, tabs, filters and counts (docs/admin-handoff.md,
 * "Applications list"). Pure functions, shared by the server (which builds rows)
 * and the browser (which filters and sorts them), and tested with the sample data.
 *
 * Rows carry only what the list shows. Emails and phone numbers stay on the server:
 * they are used for the "Applied twice" check, then left out. Searching by phone
 * number asks the server which applications match (searchByPhone in list-actions).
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
import { categoryLine, noCategories, type Categories } from "@/lib/admin/categories";
import { aiScore, type AiConfidence, type AiRatings, type AiRoute } from "@/lib/admin/ai-score";
import type { Answers, ApplicationType, Option } from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";
import { indiaDay } from "@/lib/format";

export type DecisionStatus =
  "in_review" | "interview" | "shortlisted" | "accepted" | "waitlisted" | "declined" | "duplicate";

export const decisionLabels: Record<DecisionStatus, string> = {
  in_review: "In review",
  interview: "Interview",
  shortlisted: "Shortlisted",
  accepted: "Accepted",
  waitlisted: "Waitlist",
  declined: "Declined",
  duplicate: "Duplicate",
};

/** Still on the way to a result: any of these blocks releasing results. */
export function isUndecided(status: DecisionStatus): boolean {
  return status === "in_review" || status === "interview" || status === "shortlisted";
}

/** What the status chip can say: the team's decision, or that it is not sent yet. */
export type RowStatus = DecisionStatus | "draft";

export const statusLabels: Record<RowStatus, string> = { ...decisionLabels, draft: "Draft" };

/** Leads only: the AI's ratings of an application. */
export type AiSource = { ratings: AiRatings; confidence: AiConfidence };

/** What the list shows of an AI Score. */
export type ListAi = { score: number; route: AiRoute; confidence: AiConfidence };

/** Someone on the review team, as a choice for assigning and filtering. */
export type TeamOption = { id: string; name: string; isLead: boolean; me: boolean };

/** The one team member looking after an application. */
export type Assignee = { id: string; name: string; me: boolean };

/** One row of `admin_application_list` (the database function). */
export type ListSource = {
  id: string;
  created_at: string;
  submitted_at: string | null;
  answers: unknown;
  decision: DecisionStatus;
  duplicate_of: string | null;
  /** I stepped aside from it because I know the founder. */
  stepped_aside: boolean;
  reviews_done: number;
  score: number | string | null;
  /** Leads only (loadAiSources). */
  ai?: AiSource;
  /** From application_assignees; missing when nobody is assigned. */
  assignee?: Assignee;
  /** From application_categories; missing when the team has not sorted it. */
  categories?: Categories;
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
  /** Submitted reviews. One is enough. */
  reviewsDone: number;
  /** Null when there are no reviews yet, or when this person may not see it yet. */
  score: number | null;
  /** Leads only. Null when it has no AI Score, or is a duplicate. */
  ai: ListAi | null;
  /** Null when nobody is assigned. */
  assignee: Assignee | null;
  /** What it does and who it sells to; both empty until the team sorts it. */
  categories: Categories;
  /** "Food and drink · D2C, B2B" */
  categoryLine: string | null;
  sentAt: string;
  /** "13 Dec", India time */
  sentLabel: string;
  /** Set while the founder has not sent it; null once sent. */
  draft: DraftProgress | null;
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

function listAi(s: ListSource, answers: Answers): ListAi | null {
  if (!s.ai || s.decision === "duplicate") return null;
  const { score, route } = aiScore(answers, s.ai.ratings);
  return { score, route, confidence: s.ai.confidence };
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
      score: score !== null && Number.isFinite(score) ? score : null,
      ai: listAi(s, answers),
      assignee: s.assignee ?? null,
      categories: s.categories ?? noCategories,
      categoryLine: s.categories ? categoryLine(s.categories) : null,
      sentAt,
      sentLabel: sentDay.format(new Date(sentAt)),
      draft: null,
    };
  });
}

// ---------------------------------------------------------------------------
// Drafts
// ---------------------------------------------------------------------------

/** How far a founder got, and whether a lead can remind them. */
export type DraftProgress = {
  /** 1-based; 0 when nothing is saved yet. */
  lastStep: number;
  /** Steps in the form, plus the review step. */
  totalSteps: number;
  stepName: string | null;
  /** "16 Dec, 10:05 am", India time */
  savedLabel: string;
  /** Null when this form has no reminder email (only the local one does). */
  reminder: "ready" | "sent-today" | "no-email" | null;
};

/** The parts of a draft's row that its progress comes from. */
export type DraftSource = {
  answers: unknown;
  answers_updated_at: string;
  application_reminders: { sent_on: string }[];
};

const savedTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

/** An answer someone gave, rather than an empty field the form saved. */
function isGiven(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return value !== null && value !== undefined && value !== false;
}

export function draftProgress(
  type: ApplicationType,
  draft: DraftSource,
  now = new Date(),
): DraftProgress {
  const steps = getForm(type).steps;
  const answers = (draft.answers ?? {}) as Answers;
  const lastStep = steps.findLastIndex((s) => Object.values(answers[s.id] ?? {}).some(isGiven)) + 1;
  const today = indiaDay(now);
  return {
    lastStep,
    totalSteps: steps.length + 1,
    stepName: steps[lastStep - 1]?.title ?? null,
    savedLabel: savedTime.format(new Date(draft.answers_updated_at)),
    reminder:
      type !== "local"
        ? null
        : !str(answers, "you", "email")
          ? "no-email"
          : draft.application_reminders.some((r) => r.sent_on === today)
            ? "sent-today"
            : "ready",
  };
}

/** Draft rows for the same list as sent applications. Nothing is reviewed or checked yet. */
export function buildDraftRows(
  type: ApplicationType,
  drafts: readonly (DraftSource & { id: string; created_at: string })[],
): ListRow[] {
  const rows = buildListRows(
    type,
    drafts.map((d) => ({
      id: d.id,
      created_at: d.created_at,
      submitted_at: null,
      answers: d.answers,
      decision: "in_review",
      duplicate_of: null,
      stepped_aside: false,
      reviews_done: 0,
      score: null,
    })),
  );
  return rows.map((row, i) => ({
    ...row,
    checks: [],
    checkSummary: null,
    // Drafts sort by when they were last saved.
    sentAt: drafts[i]!.answers_updated_at,
    draft: draftProgress(type, drafts[i]!),
  }));
}

// ---------------------------------------------------------------------------
// Tabs, filters and sorting
// ---------------------------------------------------------------------------

export const TABS = [
  { key: "all", label: "All" },
  { key: "interview", label: "Interview" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "accepted", label: "Accepted" },
  { key: "waitlisted", label: "Waitlist" },
  { key: "declined", label: "Declined" },
  { key: "draft", label: "Draft" },
] as const;

export type Tab = (typeof TABS)[number]["key"];

/** Lists hold any number of choices, and a row needs to match one of them; empty is any. */
export type ListFilters = {
  tab: Tab;
  q: string;
  /** In review, Interview and so on. Only the All tab offers it: the others are one status each. */
  status: readonly string[];
  stage: readonly string[];
  place: readonly ("home" | "outside" | "unclear")[];
  commitment: "" | "yes" | "unsure";
  check: "" | "some" | "none";
  area: readonly string[];
  /** Leads only: what the AI Score suggests doing next. */
  route: readonly AiRoute[];
  /** "me", "none" (nobody is assigned) or a team member's id. */
  assignee: readonly string[];
  /** Values from lib/admin/categories.ts, or "none" (not sorted yet). */
  sector: readonly string[];
  segment: readonly string[];
  /** "ai" is the highest AI Score first, "ai-low" the lowest. */
  sort: "old" | "new" | "score" | "ai" | "ai-low";
};

export const defaultFilters: ListFilters = {
  tab: "all",
  q: "",
  status: [],
  stage: [],
  place: [],
  commitment: "",
  check: "",
  area: [],
  route: [],
  assignee: [],
  sector: [],
  segment: [],
  sort: "old",
};

/** What the list opens with: the highest AI Score first, for those who see AI Scores. */
export function startingFilters(hasAi: boolean): ListFilters {
  return { ...defaultFilters, sort: hasAi ? "ai" : "old" };
}

/** Choices for the status filter. Duplicates are in no tab, so they are not offered. */
export const STATUS_OPTIONS: readonly (readonly [DecisionStatus, string])[] = (
  ["in_review", "interview", "shortlisted", "accepted", "waitlisted", "declined"] as const
).map((s) => [s, decisionLabels[s]]);

/** Duplicates are in no tab: the application that was kept stands for the founder. */
export function inTab(row: ListRow, tab: Tab): boolean {
  switch (tab) {
    case "all":
      return row.draft === null && row.decision !== "duplicate";
    case "draft":
      return row.draft !== null;
    default:
      return row.decision === tab;
  }
}

/**
 * The next application to review after this one: In review, with no review yet, and
 * not one you stepped aside from. Yours first, then ones nobody is assigned to, then
 * teammates'. In the order they were sent, then from the start.
 */
export function nextToReview(rows: readonly ListSource[], currentId: string): string | null {
  const sent = (r: ListSource) => Date.parse(r.submitted_at ?? r.created_at);
  const ordered = [...rows].sort((a, b) => sent(a) - sent(b));
  const at = ordered.findIndex((r) => r.id === currentId);
  const open = [...ordered.slice(at + 1), ...ordered.slice(0, Math.max(at, 0))].filter(
    (r) => r.decision === "in_review" && r.reviews_done === 0 && !r.stepped_aside,
  );
  const next = open.find((r) => r.assignee?.me) ?? open.find((r) => !r.assignee) ?? open[0];
  return next?.id ?? null;
}

/** Applications whose phone number matches the search text, found by the server. */
export type PhoneHits = ReadonlySet<string>;
const noHits: PhoneHits = new Set();

/** True when nothing is chosen, one of the choices is set, or "none" is chosen and nothing is set. */
function matchesAny(choices: readonly string[], set: readonly string[]): boolean {
  if (choices.length === 0) return true;
  return set.length === 0 ? choices.includes("none") : set.some((v) => choices.includes(v));
}

function matches(row: ListRow, f: ListFilters, phoneHits: PhoneHits): boolean {
  const q = f.q.trim().toLowerCase();
  if (
    q &&
    !phoneHits.has(row.id) &&
    ![row.business, row.founder, row.place].join(" ").toLowerCase().includes(q)
  )
    return false;
  if (f.tab === "all" && f.status.length > 0 && !f.status.includes(row.decision)) return false;
  if (f.stage.length > 0 && !(row.stage && f.stage.includes(row.stage))) return false;
  if (f.place.length > 0) {
    const status = row.placeStatus === "blank" ? "unclear" : row.placeStatus;
    if (!f.place.includes(status)) return false;
  }
  if (f.commitment && row.commitment !== f.commitment) return false;
  if (f.check === "some" && row.checks.length === 0) return false;
  if (f.check === "none" && row.checks.length > 0) return false;
  // Drafts have no AI Score, so this filter does not apply to them.
  if (f.route.length > 0 && !row.draft && !(row.ai && f.route.includes(row.ai.route))) return false;
  // Nor are they assigned to anyone.
  if (f.assignee.length > 0 && !row.draft) {
    const id = row.assignee?.id ?? "none";
    if (!f.assignee.some((who) => (who === "me" ? row.assignee?.me : who === id))) return false;
  }
  // Nor sorted.
  if (!row.draft) {
    const { sectors, segments } = row.categories;
    if (!matchesAny(f.sector, sectors) || !matchesAny(f.segment, segments)) return false;
  }
  return true;
}

/** The rows in a tab after every filter except the help area (the buttons count these). */
export function baseRows(
  rows: readonly ListRow[],
  f: ListFilters,
  phoneHits: PhoneHits = noHits,
): ListRow[] {
  return rows.filter((r) => inTab(r, f.tab) && matches(r, f, phoneHits));
}

/** What the list shows: tab, filters, help area and sort. */
export function visibleRows(
  rows: readonly ListRow[],
  f: ListFilters,
  phoneHits?: PhoneHits,
): ListRow[] {
  const shown = baseRows(rows, f, phoneHits).filter(
    (r) => f.area.length === 0 || f.area.some((area) => r.areas.includes(area)),
  );
  const time = (r: ListRow) => Date.parse(r.sentAt);
  return shown.sort((a, b) => {
    if (f.sort === "new") return time(b) - time(a);
    if (f.sort === "score" || f.sort === "ai" || f.sort === "ai-low") {
      const [x, y] =
        f.sort === "score" ? [a.score, b.score] : [a.ai?.score ?? null, b.ai?.score ?? null];
      // No score (none yet, or hidden from you) sorts last, so order never hints at it.
      if (x === null && y === null) return time(a) - time(b);
      if (x === null) return 1;
      if (y === null) return -1;
      return (f.sort === "ai-low" ? x - y : y - x) || time(a) - time(b);
    }
    return time(a) - time(b);
  });
}

export function tabCounts(rows: readonly ListRow[], drafts: number): Record<Tab, number> {
  const counts = Object.fromEntries(TABS.map((t) => [t.key, 0])) as Record<Tab, number>;
  for (const row of rows) {
    for (const t of TABS) if (inTab(row, t.key)) counts[t.key] += 1;
  }
  counts.draft = drafts;
  return counts;
}

/** Live counts for the help-area buttons: the current tab and filters, every area. */
export function areaCounts(
  rows: readonly ListRow[],
  f: ListFilters,
  phoneHits?: PhoneHits,
): Record<string, number> {
  const base = baseRows(rows, f, phoneHits);
  return Object.fromEntries(
    HELP_AREA_BUTTONS.map((area) => [area, base.filter((r) => r.areas.includes(area)).length]),
  );
}

/**
 * Counts for the choices in the sector or segment filter: how many applications each would
 * show on its own, within the current tab and every other filter. "none" counts the ones
 * not sorted yet. An application with two sectors counts under both.
 */
export function categoryCounts(
  rows: readonly ListRow[],
  f: ListFilters,
  key: "sector" | "segment",
  phoneHits?: PhoneHits,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { categories } of visibleRows(rows, { ...f, [key]: [] }, phoneHits)) {
    const set = key === "sector" ? categories.sectors : categories.segments;
    for (const value of set.length > 0 ? set : ["none"]) counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

/** Accepted, Shortlisted and Interview, for the journey and the places bar. */
export function placesTaken(rows: readonly ListRow[]): {
  accepted: number;
  shortlisted: number;
  interview: number;
} {
  const count = (status: DecisionStatus) => rows.filter((r) => r.decision === status).length;
  return {
    accepted: count("accepted"),
    shortlisted: count("shortlisted"),
    interview: count("interview"),
  };
}
