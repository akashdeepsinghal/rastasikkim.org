"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import {
  searchByPhone,
  setAssignees,
  setDecisions,
  type DecisionChange,
} from "@/app/(admin)/admin/list-actions";
import { AiCell, aiLine, routeOptions } from "@/components/admin/ai-score";
import { DraftProgressView, ReminderButton } from "@/components/admin/draft-panel";
import { Journey } from "@/components/admin/journey";
import { filterInUse, MultiFilter } from "@/components/admin/multi-filter";
import {
  openSearchList,
  searchHash,
  setSearchText,
  useSearchText,
} from "@/components/admin/search-text";
import { StatusChip } from "@/components/admin/status-chip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SECTORS, SEGMENTS } from "@/lib/admin/categories";
import { phoneQuery } from "@/lib/admin/checks";
import {
  areaCounts,
  categoryCounts,
  defaultFilters,
  HELP_AREA_BUTTONS,
  helpAreaLabel,
  placesTaken,
  startingFilters,
  STATUS_OPTIONS,
  tabCounts,
  TABS,
  visibleRows,
  type ListFilters,
  type ListRow,
  type TeamOption,
} from "@/lib/admin/list";
import { cn } from "@/lib/utils";

type Props = {
  programme: "local" | "residency";
  rows: ListRow[];
  /** Leads only: applications not sent yet. */
  drafts: ListRow[] | null;
  /** Everyone on the review team. */
  team: TeamOption[];
  isLead: boolean;
  /** Leads only: AI Scores could not be read. */
  aiFailed: boolean;
  /** Places in the cohort (content/facts.ts). */
  places: number;
  stageOptions: { value: string; label: string }[];
  /** Why reminder emails are off, or null when leads can send them. */
  remindersOff: string | null;
};

const field =
  "h-11 rounded-button border border-ink-soft bg-surface px-3 text-app text-ink focus-visible:border-teal";

// ---------------------------------------------------------------------------
// URL state: tab, filters and sort in the query; search text after the #, so it
// never reaches the server or its logs.
// ---------------------------------------------------------------------------

const keys = [
  "tab",
  "status",
  "stage",
  "place",
  "commitment",
  "check",
  "area",
  "route",
  "assignee",
  "sector",
  "segment",
  "sort",
] as const;

function readFilters(search: URLSearchParams, defaults: ListFilters): ListFilters {
  const f: ListFilters = { ...defaults };
  for (const key of keys) {
    // A filter with several choices repeats its key: ?stage=selling&stage=growing
    const values = search.getAll(key).filter(Boolean);
    if (values.length === 0) continue;
    (f as Record<string, unknown>)[key] = Array.isArray(defaults[key]) ? values : values[0];
  }
  // An old link, such as one to My queue (removed 28 Dec 2026).
  if (!TABS.some((t) => t.key === f.tab)) f.tab = defaults.tab;
  return f;
}

function writeUrl(f: ListFilters, programme: string, defaults: ListFilters) {
  const params = new URLSearchParams();
  if (programme !== "local") params.set("programme", programme);
  for (const key of keys) {
    const value = f[key];
    if (typeof value !== "string") for (const v of value) params.append(key, v);
    else if (value !== defaults[key]) params.set(key, value);
  }
  const query = params.toString();
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${searchHash(f.q)}`,
  );
}

type Notice = { message: string; undo?: () => Promise<void> };

const noIds: ReadonlySet<string> = new Set();

/**
 * Phone numbers are not in the browser, so when the search text looks like one, ask
 * the server which applications match (once typing pauses).
 */
function usePhoneSearch(digits: string | null) {
  const [result, setResult] = useState<{
    digits: string;
    ids: ReadonlySet<string>;
    error: string | null;
  } | null>(null);
  useEffect(() => {
    if (!digits) return;
    let current = true;
    const timer = setTimeout(async () => {
      const found = await searchByPhone(digits).catch(() => ({
        ok: false as const,
        message: "We could not search phone numbers. Try again.",
      }));
      if (!current) return;
      setResult(
        found.ok
          ? { digits, ids: new Set(found.ids), error: null }
          : { digits, ids: noIds, error: found.message },
      );
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [digits]);
  const answered = digits !== null && result?.digits === digits;
  return {
    ids: answered ? result.ids : noIds,
    error: answered ? result.error : null,
    searching: digits !== null && !answered,
  };
}

export function ApplicationsList({
  programme,
  rows,
  drafts,
  team,
  isLead,
  aiFailed,
  places,
  stageOptions,
  remindersOff,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const counts = tabCounts(rows, drafts?.length ?? 0);
  // Reviewers never receive AI Scores; until some are loaded, leads see no empty column.
  const hasAi = rows.some((r) => r.ai !== null);
  const defaults = startingFilters(hasAi);
  const [chosen, setChosen] = useState<ListFilters>(() => {
    const f = readFilters(searchParams, defaults);
    if (f.tab === "draft" && !isLead) f.tab = "all";
    // An old link to someone who has left the team.
    const people = ["me", "none", ...team.map((t) => t.id)];
    f.assignee = f.assignee.filter((who) => people.includes(who));
    if (!hasAi) {
      // A link from a lead: without AI Scores these would hide everything, with no way to see why.
      f.route = [];
      if (f.sort === "ai" || f.sort === "ai-low") f.sort = defaults.sort;
    }
    return f;
  });
  // Shared with the search in the top bar.
  const filters: ListFilters = { ...chosen, q: useSearchText() };
  // The residency form does not ask for a phone number.
  const phone = usePhoneSearch(programme === "local" ? phoneQuery(filters.q) : null);
  const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => {
    // Next keeps this list's state while another page is open. A search sent from that
    // page covers every application, so it drops the tab and filters left here.
    return openSearchList(() => {
      setChosen(startingFilters(hasAi));
      setSelected([]);
    });
  }, [hasAi]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [pending, startTransition] = useTransition();
  const tabsRef = useRef<HTMLDivElement>(null);

  const update = (patch: Partial<ListFilters>) => {
    const next = { ...filters, ...patch };
    if (patch.q !== undefined) setSearchText(patch.q);
    setChosen(next);
    writeUrl(next, programme, defaults);
    if (patch.tab) setSelected([]);
  };

  /** Clears the search and filters, and keeps the tab and sort order. */
  const clearFilters = () => {
    update({ ...defaultFilters, tab: filters.tab, sort: filters.sort });
    // The button goes away with the filters, so keep the keyboard's place in the list.
    tabsRef.current?.focus();
  };

  /** Journey tiles count everyone in a stage, so opening one drops the search and filters. */
  const openStage = (tab: ListFilters["tab"]) => {
    update({ ...defaultFilters, tab, sort: filters.sort });
    // Brings the list into view on small screens.
    tabsRef.current?.focus();
  };

  const onDrafts = filters.tab === "draft";
  // Drafts stay out of `rows`, so counts, places and results only ever see sent applications.
  const source = onDrafts ? (drafts ?? []) : rows;
  const shown = visibleRows(source, filters, phone.ids);
  const areas = areaCounts(source, filters, phone.ids);
  const taken = placesTaken(rows);
  const filtered = Boolean(
    filters.q ||
    (filters.status.length && filters.tab === "all") ||
    filters.stage.length ||
    filters.place.length ||
    filters.commitment ||
    filters.check ||
    (filters.route.length && !onDrafts) ||
    (filters.assignee.length && !onDrafts) ||
    (filters.sector.length && !onDrafts) ||
    (filters.segment.length && !onDrafts) ||
    filters.area.length,
  );
  const tabs = TABS.filter((t) => t.key !== "draft" || isLead);
  const canSelect = isLead && !onDrafts;
  const selectedRows = shown.filter((r) => selected.includes(r.id));
  const selecting = canSelect && selectedRows.length > 0;

  const run = (work: () => Promise<Notice | string>) =>
    startTransition(async () => {
      setFailure(null);
      const result = await work();
      if (typeof result === "string") setFailure(result);
      else {
        setNotice(result);
        setSelected([]);
      }
      router.refresh();
    });

  const decide = (status: DecisionChange["status"], label: string) =>
    run(async () => {
      const ids = selectedRows.map((r) => r.id);
      const result = await setDecisions(ids.map((id) => ({ id, status })));
      if (!result.ok) return result.message;
      const n = result.previous.length;
      return {
        message: `Moved ${n === 1 ? "1 application" : `${n} applications`} to ${label}.`,
        undo: async () => {
          const undone = await setDecisions(result.previous);
          setNotice(undone.ok ? { message: "Undone." } : null);
          if (!undone.ok) setFailure(undone.message);
          router.refresh();
        },
      };
    });

  const assign = (person: TeamOption | null) =>
    run(async () => {
      const result = await setAssignees(
        selectedRows.map((r) => ({ id: r.id, assigneeId: person?.id ?? null })),
      );
      setAssigning(false);
      if (!result.ok) return result.message;
      const { previous, skipped } = result;
      const n = previous.length;
      const count = n === 1 ? "1 application" : `${n} applications`;
      const who = person?.me ? "you" : person?.name;
      const done =
        n === 0
          ? "Nothing to change."
          : person
            ? `Assigned ${count} to ${who}.`
            : `Nobody is assigned to ${count} now.`;
      return {
        message:
          skipped === 0
            ? done
            : `${done} Skipped ${skipped}: ${person?.me ? "you" : "they"} stepped aside.`,
        undo:
          n === 0
            ? undefined
            : async () => {
                const undone = await setAssignees(previous);
                setNotice(undone.ok ? { message: "Undone." } : null);
                if (!undone.ok) setFailure(undone.message);
                router.refresh();
              },
      };
    });

  return (
    <div className="flex flex-col gap-7">
      {programme === "local" || rows.length > 0 || drafts?.length ? (
        <Journey
          applications={counts.all}
          inReview={rows.filter((r) => r.decision === "in_review").length}
          drafts={drafts?.length ?? null}
          {...taken}
          places={programme === "local" ? places : null}
          onOpen={openStage}
        />
      ) : null}
      {programme === "local" ? <PlacesBar places={places} {...taken} /> : null}

      {programme === "residency" && rows.length === 0 && !drafts?.length ? (
        <Empty
          title="No residency applications yet"
          text="Founders applying to live and build in Rey will appear here, with the same review steps."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div
            ref={tabsRef}
            tabIndex={-1}
            role="group"
            aria-label="Show"
            className="flex [scrollbar-width:none] gap-1 overflow-x-auto border-b border-line"
          >
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={filters.tab === t.key}
                onClick={() => update({ tab: t.key })}
                className={cn(
                  "flex min-h-11 shrink-0 items-center gap-2 border-b-[3px] px-3.5 font-medium whitespace-nowrap",
                  filters.tab === t.key
                    ? "border-teal text-ink"
                    : "border-transparent text-ink-soft hover:text-ink",
                )}
              >
                {t.label}
                <span className="font-normal text-ink-soft tabular-nums">{counts[t.key]}</span>
              </button>
            ))}
          </div>

          <Filters
            filters={filters}
            update={update}
            stageOptions={stageOptions}
            ai={hasAi && !onDrafts}
            team={onDrafts ? null : team}
            categories={
              programme === "local" && !onDrafts
                ? {
                    sector: categoryCounts(source, filters, "sector", phone.ids),
                    segment: categoryCounts(source, filters, "segment", phone.ids),
                  }
                : null
            }
            searchHint={
              programme === "local"
                ? "Search business, founder, place or phone"
                : "Search business, founder or place"
            }
          />
          <div
            role="group"
            aria-label="Filter by help needed"
            className="flex [scrollbar-width:none] items-center gap-2 overflow-x-auto max-[760px]:flex-nowrap min-[761px]:flex-wrap"
          >
            <span className="mr-1 shrink-0 text-ink-soft">Needs help with</span>
            {HELP_AREA_BUTTONS.map((area) => {
              const on = filters.area.includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    update({
                      area: on ? filters.area.filter((a) => a !== area) : [...filters.area, area],
                    })
                  }
                  className={cn(
                    "flex min-h-11 shrink-0 items-center gap-2 rounded-button border px-3.5 font-medium whitespace-nowrap",
                    on ? filterInUse : "border-[#cfc4b2] hover:bg-cream",
                  )}
                >
                  {helpAreaLabel(area)}
                  <span className="font-normal tabular-nums">{areas[area]}</span>
                </button>
              );
            })}
          </div>

          {filtered ? (
            <div className="flex flex-wrap items-center gap-x-4">
              <p role="status" className="font-medium tabular-nums">
                {phone.searching && shown.length === 0
                  ? "Searching phone numbers…"
                  : `Showing ${shown.length} of ${counts[filters.tab]}`}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 font-medium text-teal underline-offset-4 hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : null}

          {selecting || notice || failure ? (
            // Pinned to the bottom of the screen, so it shows wherever the list is scrolled to
            // and never moves it. Clicks beside the panel reach the list.
            <div
              data-bottom-panel
              className="pointer-events-none fixed inset-x-0 bottom-0 z-20 animate-fade-in pb-[max(16px,env(safe-area-inset-bottom))]"
            >
              <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-[clamp(16px,3vw,40px)] *:pointer-events-auto">
                {failure ? (
                  <div
                    className={cn(
                      "flex items-center gap-x-4 rounded-[10px] border border-error bg-surface px-4 py-2",
                      panelShadow,
                    )}
                  >
                    <p role="alert" className="mr-auto font-medium text-error">
                      {failure}
                    </p>
                    <button
                      type="button"
                      onClick={() => setFailure(null)}
                      className="min-h-11 font-medium text-ink-soft"
                      aria-label="Dismiss error"
                    >
                      ×
                    </button>
                  </div>
                ) : null}
                {selecting ? (
                  <div
                    role="group"
                    aria-label="Selected applications"
                    className={cn(
                      "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] bg-ink py-2.5 pr-3 pl-4 text-paper",
                      panelShadow,
                    )}
                  >
                    <strong className="mr-auto font-medium">{selectedRows.length} selected</strong>
                    <BulkButton disabled={pending} onClick={() => decide("interview", "Interview")}>
                      Move to interview
                    </BulkButton>
                    <BulkButton
                      disabled={pending}
                      onClick={() => decide("shortlisted", "Shortlisted")}
                    >
                      Shortlist
                    </BulkButton>
                    <BulkButton disabled={pending} onClick={() => decide("waitlisted", "Waitlist")}>
                      Waitlist
                    </BulkButton>
                    <BulkButton disabled={pending} onClick={() => decide("declined", "Declined")}>
                      Decline
                    </BulkButton>
                    <BulkButton disabled={pending} onClick={() => setAssigning(true)}>
                      Assign
                    </BulkButton>
                    <button
                      type="button"
                      onClick={() => setSelected([])}
                      className="min-h-11 px-3 font-medium"
                    >
                      Clear
                    </button>
                  </div>
                ) : notice ? (
                  <div
                    role="status"
                    className={cn(
                      "flex items-center gap-x-4 rounded-[10px] border border-line bg-surface px-4 py-2",
                      panelShadow,
                    )}
                  >
                    <span className="mr-auto min-w-0 break-words">{notice.message}</span>
                    {notice.undo ? (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => startTransition(notice.undo!)}
                        className="min-h-11 font-medium text-teal underline-offset-4 hover:underline"
                      >
                        Undo
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setNotice(null)}
                      className="min-h-11 font-medium text-ink-soft"
                      aria-label="Dismiss"
                    >
                      ×
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {phone.error ? (
            <p role="alert" className="font-medium text-error">
              {phone.error}
            </p>
          ) : null}

          {aiFailed ? (
            <p role="alert" className="font-medium text-error">
              We could not load the AI Scores. Reload the page to try again.
            </p>
          ) : null}

          {onDrafts ? (
            <p className="max-w-[64ch] text-[16px] text-ink-soft">
              These founders started but haven&rsquo;t sent their application. You can read their
              answers so far, and they can still change them.
              {remindersOff ? ` ${remindersOff}` : ""}
            </p>
          ) : null}

          {shown.length > 0 ? (
            <Rows
              rows={shown}
              selectable={canSelect}
              selected={selected}
              setSelected={setSelected}
              drafts={onDrafts}
              ai={hasAi && !onDrafts}
              sort={filters.sort}
              onSort={(sort) => update({ sort })}
              remindersOff={remindersOff}
            />
          ) : phone.searching || phone.error ? null : (
            <Empty
              title={
                filtered ? "No applications match" : onDrafts ? "No drafts" : "Nothing here yet"
              }
              text={
                filtered
                  ? "Try a different search, or clear the filters."
                  : onDrafts
                    ? "Everyone who started an application has sent it."
                    : "Applications will appear here once someone moves them to this stage."
              }
              action={
                filtered || filters.tab !== "all"
                  ? {
                      label: "See all applications",
                      onClick: () => update(defaults),
                    }
                  : undefined
              }
            />
          )}
          {/* Room to scroll the last applications clear of the panel at the bottom. */}
          {selecting || notice || failure ? (
            <div aria-hidden className="h-36 min-[761px]:h-10" />
          ) : null}
        </div>
      )}

      {isLead ? (
        <AssignDialog
          open={assigning}
          onOpenChange={setAssigning}
          team={team}
          pending={pending}
          onAssign={assign}
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

function PlacesBar({
  places,
  accepted,
  shortlisted,
  interview,
}: {
  places: number;
  accepted: number;
  shortlisted: number;
  interview: number;
}) {
  return (
    <section aria-label="Cohort places" className="flex flex-col gap-3">
      <div
        aria-hidden
        className="grid gap-[clamp(1px,0.3vw,4px)]"
        style={{ gridTemplateColumns: `repeat(${places}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: places }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-7 rounded-[3px]",
              i < accepted
                ? "bg-wine"
                : i < accepted + shortlisted
                  ? "bg-[#b8706a]"
                  : i < accepted + shortlisted + interview
                    ? "bg-saffron"
                    : "bg-line",
            )}
          />
        ))}
      </div>
      <p className="flex flex-wrap gap-x-6 gap-y-1.5">
        <strong className="font-semibold">
          {accepted} of {places} places filled
          {shortlisted > 0 ? `, ${shortlisted} shortlisted` : ""}
          {interview > 0 ? `, ${interview} at interview` : ""}
        </strong>
        <Legend className="bg-wine">Accepted</Legend>
        <Legend className="bg-[#b8706a]">Shortlisted</Legend>
        <Legend className="bg-saffron">Interview</Legend>
        <Legend className="bg-line">Open</Legend>
      </p>
    </section>
  );
}

function Legend({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 text-ink-soft">
      <span aria-hidden className={cn("h-3.5 w-2.5 rounded-[2px]", className)} />
      {children}
    </span>
  );
}

function Filters({
  filters,
  update,
  stageOptions,
  ai,
  team,
  categories,
  searchHint,
}: {
  filters: ListFilters;
  update: (patch: Partial<ListFilters>) => void;
  stageOptions: { value: string; label: string }[];
  /** AI Scores are on show: offer their filter and sort. */
  ai: boolean;
  /** Who to filter by; null on drafts, which are not assigned. */
  team: TeamOption[] | null;
  /** Counts for the sector and segment filters; null hides them (sent local applications only). */
  categories: { sector: Record<string, number>; segment: Record<string, number> } | null;
  searchHint: string;
}) {
  const box = "max-[760px]:min-w-0 max-[760px]:flex-[1_1_140px]";
  const multi = (
    label: string,
    key: "status" | "stage" | "place" | "route" | "assignee" | "sector" | "segment",
    any: string,
    options: readonly (readonly [string, string])[],
    counts?: Record<string, number>,
  ) => (
    <MultiFilter
      label={label}
      any={any}
      options={options}
      chosen={filters[key]}
      counts={counts}
      highlight
      onChange={(values) => update({ [key]: values } as Partial<ListFilters>)}
      className={cn(field, box, "w-[200px]")}
    />
  );
  const select = (
    label: string,
    key: "commitment" | "check" | "sort",
    options: [string, string][],
  ) => (
    <select
      aria-label={label}
      value={filters[key]}
      // The sort order is always set and hides nothing, so it is never marked.
      data-active={key !== "sort" && filters[key] !== ""}
      onChange={(e) => update({ [key]: e.target.value } as Partial<ListFilters>)}
      className={cn(
        field,
        box,
        "select-chevron pr-9",
        key !== "sort" && filters[key] !== "" && filterInUse,
      )}
    >
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
  return (
    <div className="flex flex-wrap gap-2.5">
      <input
        type="search"
        aria-label="Search applications"
        placeholder={searchHint}
        value={filters.q}
        onChange={(e) => update({ q: e.target.value })}
        className={cn(field, "min-w-0 flex-[1_1_260px]")}
      />
      {filters.tab === "all" ? multi("Status", "status", "Any status", STATUS_OPTIONS) : null}
      {categories
        ? multi(
            "Sector",
            "sector",
            "Any sector",
            [
              ...SECTORS.map((o) => [o.value, o.label] as const),
              ["none", "Sector not set"] as const,
            ],
            categories.sector,
          )
        : null}
      {categories
        ? multi(
            "Segment",
            "segment",
            "Any segment",
            [
              ...SEGMENTS.map((o) => [o.value, o.label] as const),
              ["none", "Segment not set"] as const,
            ],
            categories.segment,
          )
        : null}
      {multi(
        "Business today",
        "stage",
        "Any stage",
        stageOptions.map((o) => [o.value, o.label]),
      )}
      {multi("Based in", "place", "Any place", [
        ["home", "Gangtok district"],
        ["outside", "Outside Gangtok"],
        ["unclear", "Place not clear"],
      ])}
      {select("Time commitment", "commitment", [
        ["", "Any commitment"],
        ["yes", "Yes to hours and sessions"],
        ["unsure", "Unsure or no"],
      ])}
      {select("Checks", "check", [
        ["", "Any checks"],
        ["some", "Needs a check"],
        ["none", "Nothing to check"],
      ])}
      {ai ? multi("AI Score route", "route", "Any AI route", routeOptions) : null}
      {team
        ? multi("Assigned to", "assignee", "Assigned to anyone", [
            ["me", "Assigned to me"],
            ["none", "Not assigned"],
            ...team.filter((t) => !t.me).map((t) => [t.id, t.name] as [string, string]),
          ])
        : null}
      {select("Sort", "sort", [
        ["old", "Oldest first"],
        ["new", "Newest first"],
        ["score", ai ? "Highest review score" : "Highest score"],
        ...(ai
          ? ([
              ["ai", "Highest AI Score"],
              ["ai-low", "Lowest AI Score"],
            ] as [string, string][])
          : []),
      ])}
    </div>
  );
}

/** Lifts the bottom panel off the list it covers. */
const panelShadow = "shadow-[0_8px_24px_rgba(31,26,23,0.18)]";

function BulkButton(props: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-11 rounded-button border border-[#82776f] px-3.5 font-medium hover:bg-[#3a322d] disabled:opacity-60"
    />
  );
}

function CheckLine({ text }: { text: string }) {
  return (
    <span className="flex gap-1.5 font-medium text-check">
      <svg
        aria-hidden
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="mt-[3px] shrink-0"
      >
        <path d="M8 2 14.5 13.5h-13Z" strokeLinejoin="round" />
        <path d="M8 6.5v3.2M8 11.4v.4" />
      </svg>
      <span>{text}</span>
    </span>
  );
}

function Status({ row }: { row: ListRow }) {
  return <StatusChip status={row.draft ? "draft" : row.decision} />;
}

/** "No reviews yet", "1 review". One is enough, so there is no target to count towards. */
function reviewCount(done: number): string {
  return done === 0 ? "No reviews yet" : done === 1 ? "1 review" : `${done} reviews`;
}

function Reviews({ row }: { row: ListRow }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
      {row.score !== null ? (
        <strong className="text-[16px] font-semibold">{row.score.toFixed(1)}</strong>
      ) : null}
      <span className="text-ink-soft">{reviewCount(row.reviewsDone)}</span>
    </span>
  );
}

/** Who is looking after it. `inline` says so in full, where no column heading does. */
function AssignedTo({ row, inline = false }: { row: ListRow; inline?: boolean }) {
  if (!row.assignee) {
    return (
      <span className="text-ink-soft">
        <span aria-hidden>{inline ? "Assigned to -" : "-"}</span>
        <span className="sr-only">Not assigned</span>
      </span>
    );
  }
  const { me, name } = row.assignee;
  return (
    <span className={cn("break-words text-ink", me && "font-medium text-wine")}>
      {inline ? `Assigned to ${me ? "you" : name}` : me ? "You" : name}
    </span>
  );
}

/** The AI Score column heading: click for highest first, again for lowest first. */
function AiHeading({
  className,
  sort,
  onSort,
}: {
  className: string;
  sort: ListFilters["sort"];
  onSort: (sort: ListFilters["sort"]) => void;
}) {
  const on = sort === "ai" || sort === "ai-low";
  const Arrow = sort === "ai" ? ArrowDown : sort === "ai-low" ? ArrowUp : ArrowUpDown;
  return (
    <th
      scope="col"
      aria-sort={sort === "ai" ? "descending" : sort === "ai-low" ? "ascending" : undefined}
      className={className}
    >
      <button
        type="button"
        title={sort === "ai" ? "Sort lowest first" : "Sort highest first"}
        onClick={() => onSort(sort === "ai" ? "ai-low" : "ai")}
        className={cn(
          "flex min-h-11 w-full items-center gap-1.5 px-3 text-left hover:text-ink",
          on && "text-ink",
        )}
      >
        AI Score
        <Arrow aria-hidden size={14} className="shrink-0" />
      </button>
    </th>
  );
}

function Rows({
  rows,
  selectable,
  selected,
  setSelected,
  drafts,
  ai,
  sort,
  onSort,
  remindersOff,
}: {
  rows: ListRow[];
  selectable: boolean;
  selected: string[];
  setSelected: (ids: string[]) => void;
  /** Drafts show progress and a reminder where sent applications show reviews. */
  drafts: boolean;
  /** Leads: show AI Scores. */
  ai: boolean;
  sort: ListFilters["sort"];
  onSort: (sort: ListFilters["sort"]) => void;
  remindersOff: string | null;
}) {
  const allOn = rows.every((r) => selected.includes(r.id));
  const toggle = (id: string) =>
    setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const td = "border-b border-line px-3 py-4 align-top";
  const th =
    "border-b border-line bg-cream px-3 py-3 text-left text-small font-medium text-ink-soft";

  return (
    <>
      {/* Wide screens: a table. */}
      <div className="overflow-x-auto max-[760px]:hidden">
        <table className="w-full min-w-[1080px] table-fixed border-separate border-spacing-0 overflow-clip rounded-xl border border-line bg-surface [&_tbody_tr:last-child>*]:border-b-0">
          <caption className="sr-only">Applications</caption>
          <thead>
            <tr>
              {selectable ? (
                <th scope="col" className={cn(th, "w-12 pl-4")}>
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allOn}
                    onChange={() => setSelected(allOn ? [] : rows.map((r) => r.id))}
                    className="size-5 accent-teal"
                  />
                </th>
              ) : null}
              <th
                scope="col"
                className={cn(
                  th,
                  drafts ? "w-[23%]" : ai ? "w-[20%]" : "w-[22%]",
                  !selectable && "pl-4",
                )}
              >
                Business
              </th>
              <th scope="col" className={cn(th, drafts ? "w-[17%]" : ai ? "w-[14%]" : "w-[18%]")}>
                What they are building
              </th>
              <th scope="col" className={cn(th, drafts ? "w-[14%]" : ai ? "w-[13%]" : "w-[15%]")}>
                Business today
              </th>
              <th scope="col" className={cn(th, ai ? "w-[11%]" : "w-[12%]")}>
                Needs help with
              </th>
              {ai ? (
                <AiHeading className={cn(th, "w-[11%] p-0")} sort={sort} onSort={onSort} />
              ) : null}
              <th scope="col" className={cn(th, drafts ? "w-[20%]" : "w-[10%]")}>
                {drafts ? "Progress" : "Reviews"}
              </th>
              {drafts ? null : (
                <th scope="col" className={cn(th, ai ? "w-[11%]" : "w-[12%]")}>
                  Assigned to
                </th>
              )}
              <th scope="col" className={cn(th, drafts ? "w-[14%]" : ai ? "w-[10%]" : "w-[11%]")}>
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const on = selected.includes(row.id);
              const bg = on ? "bg-[#e6eeec]" : "group-hover:bg-[#f7f2e8]";
              return (
                <tr key={row.id} className="group">
                  {selectable ? (
                    <td className={cn(td, bg, "pl-4")}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.business ?? "application"}`}
                        checked={on}
                        onChange={() => toggle(row.id)}
                        className="size-5 accent-teal"
                      />
                    </td>
                  ) : null}
                  <th
                    scope="row"
                    className={cn(td, bg, "text-left font-normal", !selectable && "pl-4")}
                  >
                    <Link
                      href={`/admin/applications/${row.id}`}
                      title={row.business ?? undefined}
                      className="line-clamp-2 text-[16px] font-semibold text-ink hover:text-teal hover:underline"
                    >
                      {row.business ?? "Business name not given"}
                    </Link>
                    <span className="mt-0.5 block text-ink-soft">
                      {[row.founder ?? "Name not given", row.place].filter(Boolean).join(", ")}
                    </span>
                    {row.checkSummary ? (
                      <span className="mt-1 block">
                        <CheckLine text={row.checkSummary} />
                      </span>
                    ) : null}
                  </th>
                  <td className={cn(td, bg)}>
                    <span className="line-clamp-3">{row.building ?? "Not given"}</span>
                    {row.categoryLine ? (
                      <span className="mt-1 block text-ink-soft">{row.categoryLine}</span>
                    ) : null}
                  </td>
                  <td className={cn(td, bg)}>
                    <span className="block">{row.stageLabel ?? "Not given"}</span>
                    {row.sizeAndAge ? (
                      <span className="mt-0.5 block text-ink-soft">{row.sizeAndAge}</span>
                    ) : null}
                  </td>
                  <td className={cn(td, bg)}>{row.helpLabel}</td>
                  {ai ? (
                    <td className={cn(td, bg)}>
                      <AiCell ai={row.ai} />
                    </td>
                  ) : null}
                  <td className={cn(td, bg)}>
                    {row.draft ? (
                      <div className="flex flex-col items-start gap-2">
                        <DraftProgressView draft={row.draft} />
                        <ReminderButton id={row.id} draft={row.draft} off={remindersOff} />
                      </div>
                    ) : (
                      <Reviews row={row} />
                    )}
                  </td>
                  {drafts ? null : (
                    <td className={cn(td, bg)}>
                      <AssignedTo row={row} />
                    </td>
                  )}
                  <td className={cn(td, bg)}>
                    <Status row={row} />
                    <span className="mt-1 block text-small text-ink-soft">
                      {row.draft ? `Saved ${row.draft.savedLabel}` : `Sent ${row.sentLabel}`}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phones: cards. */}
      <ul className="flex flex-col border-t border-line min-[761px]:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex gap-3 border-b border-line py-4">
            {selectable ? (
              <input
                type="checkbox"
                aria-label={`Select ${row.business ?? "application"}`}
                checked={selected.includes(row.id)}
                onChange={() => toggle(row.id)}
                className="mt-1 size-5 shrink-0 accent-teal"
              />
            ) : null}
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <Link
                href={`/admin/applications/${row.id}`}
                className="flex min-w-0 flex-col gap-1.5 text-ink"
              >
                <span className="flex items-start justify-between gap-3">
                  <strong className="line-clamp-2 text-[17px] font-semibold">
                    {row.business ?? "Business name not given"}
                  </strong>
                  <Status row={row} />
                </span>
                <span className="text-ink-soft">
                  {[row.founder ?? "Name not given", row.place].filter(Boolean).join(", ")}
                </span>
                {row.building ? <span className="line-clamp-3">{row.building}</span> : null}
                {row.categoryLine ? (
                  <span className="text-ink-soft">{row.categoryLine}</span>
                ) : null}
                <span className="flex flex-wrap gap-x-3.5 gap-y-0.5 text-ink-soft">
                  {row.stageLabel ? <span>{row.stageLabel}</span> : null}
                  {row.sizeAndAge ? <span>{row.sizeAndAge}</span> : null}
                  <span>Help with: {row.helpLabel}</span>
                  {ai && row.ai ? <span className="text-ink">{aiLine(row.ai)}</span> : null}
                  {row.draft ? (
                    <span>Saved {row.draft.savedLabel}</span>
                  ) : (
                    <span>
                      {row.score !== null ? `${row.score.toFixed(1)}, ` : ""}
                      {reviewCount(row.reviewsDone)}
                    </span>
                  )}
                  {row.draft ? null : <AssignedTo row={row} inline />}
                </span>
                {row.checkSummary ? <CheckLine text={row.checkSummary} /> : null}
              </Link>
              {row.draft ? (
                <>
                  <DraftProgressView draft={row.draft} />
                  <ReminderButton id={row.id} draft={row.draft} off={remindersOff} />
                </>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-xl border border-line bg-surface px-6 py-16 text-center">
      <h2 className="font-heading text-[26px] font-medium">{title}</h2>
      <p className="max-w-[46ch] text-[16px] text-ink-soft">{text}</p>
      {action ? (
        <Button variant="outline" size="sm" className="mt-2.5" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

/** One person per application: choosing someone replaces whoever was assigned. */
function AssignDialog({
  open,
  onOpenChange,
  team,
  pending,
  onAssign,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: TeamOption[];
  pending: boolean;
  onAssign: (person: TeamOption | null) => void;
}) {
  /** A team member's id, "none", or "" before choosing. */
  const [chosen, setChosen] = useState("");
  const name = useId();
  const option = (value: string, label: React.ReactNode) => (
    <label key={value} className="flex min-h-11 items-center gap-3">
      <input
        type="radio"
        name={name}
        value={value}
        checked={chosen === value}
        onChange={() => setChosen(value)}
        className="size-5 shrink-0 accent-teal"
      />
      <span className="min-w-0 break-words">{label}</span>
    </label>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onCloseAutoFocus={() => setChosen("")}>
        <DialogHeader>
          <DialogTitle>Assign to one person</DialogTitle>
          <DialogDescription>
            Whoever you choose replaces anyone assigned before. Everyone on the team can still
            review.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="-mx-1 flex max-h-[50vh] flex-col gap-1 overflow-y-auto px-1">
          <legend className="sr-only">Assign to</legend>
          {team.map((person) =>
            option(
              person.id,
              <>
                {person.name}
                {person.me ? " (you)" : ""}
                <span className="text-ink-soft"> · {person.isLead ? "Lead" : "Reviewer"}</span>
              </>,
            ),
          )}
          {option("none", "Nobody")}
        </fieldset>
        <DialogFooter>
          <Button
            disabled={!chosen || pending}
            onClick={() => onAssign(team.find((t) => t.id === chosen) ?? null)}
          >
            {chosen === "none" ? "Clear" : "Assign"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
