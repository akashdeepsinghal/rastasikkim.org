"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, useSyncExternalStore, useTransition } from "react";

import {
  assignReviewers,
  removeAssignments,
  sendReminder,
  setDecisions,
  type DecisionChange,
} from "@/app/(admin)/admin/list-actions";
import { ReleaseButton, ReleasePanel } from "@/components/admin/release-panel";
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
import type { ReleaseStatus, TeamOption } from "@/lib/admin/applications";
import {
  areaCounts,
  defaultFilters,
  HELP_AREA_BUTTONS,
  helpAreaLabel,
  placesTaken,
  tabCounts,
  TABS,
  visibleRows,
  type ListFilters,
  type ListRow,
  type UnfinishedRow,
} from "@/lib/admin/list";
import { cn } from "@/lib/utils";

type Props = {
  programme: "local" | "residency";
  rows: ListRow[];
  unfinished: UnfinishedRow[] | null;
  team: TeamOption[];
  isLead: boolean;
  /** Places in the cohort (content/facts.ts). */
  places: number;
  stageOptions: { value: string; label: string }[];
  reminders: { approved: boolean; closed: boolean };
  /** Leads only. */
  release: ReleaseStatus | null;
  results: { allowed: boolean; date: string };
};

const field =
  "h-11 rounded-button border border-ink-soft bg-surface px-3 text-app text-ink focus-visible:border-teal";

// ---------------------------------------------------------------------------
// URL state: tab, filters and sort in the query; search text after the #, so it
// never reaches the server or its logs.
// ---------------------------------------------------------------------------

const keys = ["tab", "stage", "place", "commitment", "check", "area", "sort"] as const;

function readFilters(search: URLSearchParams): ListFilters {
  const f: ListFilters = { ...defaultFilters };
  for (const key of keys) {
    const value = search.get(key);
    if (value) (f as Record<string, string>)[key] = value;
  }
  return f;
}

function writeUrl(f: ListFilters, programme: string) {
  const params = new URLSearchParams();
  if (programme !== "local") params.set("programme", programme);
  for (const key of keys) if (f[key] !== defaultFilters[key]) params.set(key, f[key]);
  const query = params.toString();
  const hash = f.q ? `#q=${encodeURIComponent(f.q)}` : "";
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${hash}`,
  );
}

type Notice = { message: string; undo?: () => Promise<void> };

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const searchInHash = () => new URLSearchParams(window.location.hash.slice(1)).get("q") ?? "";

export function ApplicationsList({
  programme,
  rows,
  unfinished,
  team,
  isLead,
  places,
  stageOptions,
  reminders,
  release,
  results,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const counts = tabCounts(rows, unfinished?.length ?? 0);
  const [chosen, setChosen] = useState<ListFilters>(() => {
    const f = readFilters(searchParams);
    if (!searchParams.get("tab") && counts.mine > 0) f.tab = "mine";
    if (f.tab === "unfinished" && !isLead) f.tab = "all";
    return f;
  });
  // The search text comes from the # (never sent to the server) until someone types.
  const hashQ = useSyncExternalStore(subscribeToHash, searchInHash, () => "");
  const [typedQ, setTypedQ] = useState<string | null>(null);
  const filters: ListFilters = { ...chosen, q: typedQ ?? hashQ };
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const releaseId = useId();
  const [pending, startTransition] = useTransition();

  const update = (patch: Partial<ListFilters>) => {
    const next = { ...filters, ...patch };
    if (patch.q !== undefined) setTypedQ(patch.q);
    setChosen(next);
    writeUrl(next, programme);
    if (patch.tab) setSelected([]);
  };

  const shown = visibleRows(rows, filters);
  const areas = areaCounts(rows, filters);
  const taken = placesTaken(rows);
  const queue = visibleRows(rows, { ...defaultFilters, tab: "mine" });
  const filtered = Boolean(
    filters.q ||
    filters.stage ||
    filters.place ||
    filters.commitment ||
    filters.check ||
    filters.area,
  );
  const tabs = TABS.filter((t) => t.key !== "unfinished" || isLead);
  const canSelect = isLead && filters.tab !== "unfinished";
  const selectedRows = shown.filter((r) => selected.includes(r.id));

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

  const assign = (reviewerIds: string[]) =>
    run(async () => {
      const ids = selectedRows.map((r) => r.id);
      const result = await assignReviewers({ applicationIds: ids, reviewerIds });
      setAssigning(false);
      if (!result.ok) return result.message;
      const names = team.filter((t) => reviewerIds.includes(t.id)).map((t) => t.name);
      const who =
        names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
      const added = result.added;
      return {
        message:
          added.length === 0
            ? `${who} ${names.length > 1 ? "were" : "was"} already assigned.`
            : `Assigned ${who} to ${ids.length === 1 ? "1 application" : `${ids.length} applications`}.`,
        undo:
          added.length === 0
            ? undefined
            : async () => {
                const undone = await removeAssignments(added);
                setNotice(undone.ok ? { message: "Undone." } : null);
                if (!undone.ok) setFailure(undone.message);
                router.refresh();
              },
      };
    });

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <nav aria-label="Programme" className="flex gap-0.5 rounded-button bg-cream p-0.5">
          {(["local", "residency"] as const).map((p) => (
            <Link
              key={p}
              href={p === "local" ? "/admin" : "/admin?programme=residency"}
              aria-current={programme === p ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-md px-4 font-medium",
                programme === p ? "bg-surface" : "text-ink-soft hover:text-ink",
              )}
            >
              {p === "local" ? "Local founders" : "Rey residency"}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap gap-3 max-sm:w-full">
          {release ? (
            <ReleaseButton
              open={releasing}
              released={release.latest !== null && release.unreleased === 0}
              controls={releaseId}
              onToggle={() => setReleasing((r) => !r)}
            />
          ) : null}
          {queue.length > 0 ? (
            <Button asChild className="max-sm:w-full">
              <Link href={`/admin/applications/${queue[0]!.id}`}>
                Review {queue.length === 1 ? "1 application" : `${queue.length} applications`}
                <svg
                  aria-hidden
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path d="M3 9h12M10 4l5 5-5 5" />
                </svg>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {release && releasing ? (
        <ReleasePanel
          id={releaseId}
          programme={programme}
          rows={rows}
          release={release}
          allowed={results.allowed}
          resultsDate={results.date}
          onClose={() => setReleasing(false)}
        />
      ) : null}

      {programme === "local" ? <PlacesBar places={places} {...taken} /> : null}

      {programme === "residency" && rows.length === 0 ? (
        <Empty
          title="No residency applications yet"
          text="Founders applying to live and build in Rey will appear here, with the same review steps."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div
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

          {filters.tab === "unfinished" && unfinished ? (
            <UnfinishedList rows={unfinished} reminders={reminders} />
          ) : (
            <>
              <Filters filters={filters} update={update} stageOptions={stageOptions} />
              <div
                role="group"
                aria-label="Filter by help needed"
                className="flex [scrollbar-width:none] items-center gap-2 overflow-x-auto max-[760px]:flex-nowrap min-[761px]:flex-wrap"
              >
                <span className="mr-1 shrink-0 text-ink-soft">Needs help with</span>
                {HELP_AREA_BUTTONS.map((area) => {
                  const on = filters.area === area;
                  return (
                    <button
                      key={area}
                      type="button"
                      aria-pressed={on}
                      onClick={() => update({ area: on ? "" : area })}
                      className={cn(
                        "flex min-h-11 shrink-0 items-center gap-2 rounded-button border px-3.5 font-medium whitespace-nowrap",
                        on ? "border-ink bg-ink text-paper" : "border-[#cfc4b2] hover:bg-cream",
                      )}
                    >
                      {helpAreaLabel(area)}
                      <span className="font-normal tabular-nums">{areas[area]}</span>
                    </button>
                  );
                })}
              </div>

              {canSelect && selectedRows.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] bg-ink py-2.5 pr-3 pl-4 text-paper">
                  <strong className="mr-auto font-medium">{selectedRows.length} selected</strong>
                  <BulkButton disabled={pending} onClick={() => decide("interview", "Interview")}>
                    Move to interview
                  </BulkButton>
                  <BulkButton disabled={pending} onClick={() => decide("waitlisted", "Waitlist")}>
                    Waitlist
                  </BulkButton>
                  <BulkButton disabled={pending} onClick={() => setAssigning(true)}>
                    Assign reviewers
                  </BulkButton>
                  <button
                    type="button"
                    onClick={() => setSelected([])}
                    className="min-h-11 px-3 font-medium"
                  >
                    Clear
                  </button>
                </div>
              ) : null}

              {notice ? (
                <div
                  role="status"
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[10px] border border-line bg-surface px-4 py-2"
                >
                  <span className="mr-auto">{notice.message}</span>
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
              {failure ? (
                <p role="alert" className="font-medium text-error">
                  {failure}
                </p>
              ) : null}

              {shown.length > 0 ? (
                <Rows
                  rows={shown}
                  selectable={canSelect}
                  isLead={isLead}
                  selected={selected}
                  setSelected={setSelected}
                />
              ) : (
                <Empty
                  title={
                    filtered
                      ? "No applications match"
                      : filters.tab === "mine"
                        ? "You're all caught up"
                        : "Nothing here yet"
                  }
                  text={
                    filtered
                      ? "Try a different search, or clear the filters."
                      : filters.tab === "mine"
                        ? "You have reviewed everything assigned to you."
                        : "Applications will appear here once someone moves them to this stage."
                  }
                  action={
                    filtered || filters.tab !== "all"
                      ? {
                          label: "See all applications",
                          onClick: () => update({ ...defaultFilters }),
                        }
                      : undefined
                  }
                />
              )}
            </>
          )}
        </div>
      )}

      {isLead ? (
        <AssignDialog
          open={assigning}
          onOpenChange={setAssigning}
          team={team}
          count={selectedRows.length}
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
  interview,
}: {
  places: number;
  accepted: number;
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
              i < accepted ? "bg-wine" : i < accepted + interview ? "bg-saffron" : "bg-line",
            )}
          />
        ))}
      </div>
      <p className="flex flex-wrap gap-x-6 gap-y-1.5">
        <strong className="font-semibold">
          {accepted} of {places} places filled
          {interview > 0 ? `, ${interview} at interview` : ""}
        </strong>
        <Legend className="bg-wine">Accepted</Legend>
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
}: {
  filters: ListFilters;
  update: (patch: Partial<ListFilters>) => void;
  stageOptions: { value: string; label: string }[];
}) {
  const select = (label: string, key: keyof ListFilters, options: [string, string][]) => (
    <select
      aria-label={label}
      value={filters[key]}
      onChange={(e) => update({ [key]: e.target.value } as Partial<ListFilters>)}
      className={cn(field, "select-chevron max-[760px]:min-w-0 max-[760px]:flex-[1_1_140px]")}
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
        placeholder="Search business, founder or place"
        value={filters.q}
        onChange={(e) => update({ q: e.target.value })}
        className={cn(field, "min-w-0 flex-[1_1_260px]")}
      />
      {select("Business today", "stage", [
        ["", "Any stage"],
        ...stageOptions.map((o) => [o.value, o.label] as [string, string]),
      ])}
      {select("Based in", "place", [
        ["", "Any place"],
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
      {select("Sort", "sort", [
        ["old", "Oldest first"],
        ["new", "Newest first"],
        ["score", "Highest score"],
      ])}
    </div>
  );
}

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
  return <StatusChip status={row.decision} />;
}

function Reviews({ row, isLead }: { row: ListRow; isLead: boolean }) {
  return (
    <>
      <span className="flex items-baseline gap-2 tabular-nums">
        {row.score !== null ? (
          <strong className="text-[16px] font-semibold">{row.score.toFixed(1)}</strong>
        ) : null}
        <span className="text-ink-soft">
          {row.reviewsDone} of {row.reviewsOf}
        </span>
      </span>
      {row.needsMine ? (
        <span className="mt-0.5 block font-medium text-wine">Needs yours</span>
      ) : null}
      {isLead && row.decision === "in_review" && row.reviewers < 2 ? (
        <span className="mt-0.5 block text-small text-ink-soft">
          {row.reviewers === 0 ? "No reviewers yet" : "Needs 1 more reviewer"}
        </span>
      ) : null}
    </>
  );
}

function Rows({
  rows,
  selectable,
  isLead,
  selected,
  setSelected,
}: {
  rows: ListRow[];
  selectable: boolean;
  isLead: boolean;
  selected: string[];
  setSelected: (ids: string[]) => void;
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
        <table className="w-full min-w-[1000px] table-fixed border-separate border-spacing-0 overflow-clip rounded-xl border border-line bg-surface [&_tbody_tr:last-child>*]:border-b-0">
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
              <th scope="col" className={cn(th, "w-[23%]", !selectable && "pl-4")}>
                Business
              </th>
              <th scope="col" className={cn(th, "w-[25%]")}>
                What they are building
              </th>
              <th scope="col" className={cn(th, "w-[17%]")}>
                Business today
              </th>
              <th scope="col" className={cn(th, "w-[12%]")}>
                Needs help with
              </th>
              <th scope="col" className={cn(th, "w-[9%]")}>
                Reviews
              </th>
              <th scope="col" className={cn(th, "w-[11%]")}>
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
                  </td>
                  <td className={cn(td, bg)}>
                    <span className="block">{row.stageLabel ?? "Not given"}</span>
                    {row.sizeAndAge ? (
                      <span className="mt-0.5 block text-ink-soft">{row.sizeAndAge}</span>
                    ) : null}
                  </td>
                  <td className={cn(td, bg)}>{row.helpLabel}</td>
                  <td className={cn(td, bg)}>
                    <Reviews row={row} isLead={isLead} />
                  </td>
                  <td className={cn(td, bg)}>
                    <Status row={row} />
                    <span className="mt-1 block text-small text-ink-soft">
                      Sent {row.sentLabel}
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
            <Link
              href={`/admin/applications/${row.id}`}
              className="flex min-w-0 flex-1 flex-col gap-1.5 text-ink"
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
              <span className="flex flex-wrap gap-x-3.5 gap-y-0.5 text-ink-soft">
                {row.stageLabel ? <span>{row.stageLabel}</span> : null}
                {row.sizeAndAge ? <span>{row.sizeAndAge}</span> : null}
                <span>Help with: {row.helpLabel}</span>
                <span>
                  {row.score !== null ? `${row.score.toFixed(1)}, ` : ""}
                  {row.reviewsDone} of {row.reviewsOf} reviews
                </span>
                {row.needsMine ? <span className="font-medium text-wine">Needs yours</span> : null}
                {isLead && row.decision === "in_review" && row.reviewers < 2 ? (
                  <span>{row.reviewers === 0 ? "No reviewers yet" : "Needs 1 more reviewer"}</span>
                ) : null}
              </span>
              {row.checkSummary ? <CheckLine text={row.checkSummary} /> : null}
            </Link>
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

function UnfinishedList({
  rows,
  reminders,
}: {
  rows: UnfinishedRow[];
  reminders: { approved: boolean; closed: boolean };
}) {
  const router = useRouter();
  const [sending, setSending] = useState<string | null>(null);
  const [message, setMessage] = useState<{ id: string; text: string; ok: boolean } | null>(null);
  const [, startTransition] = useTransition();
  const off = !reminders.approved
    ? "Reminder emails are off until the team approves their wording."
    : reminders.closed
      ? "Applications have closed, so reminders are off."
      : null;

  const remind = (id: string) => {
    setSending(id);
    startTransition(async () => {
      const result = await sendReminder(id);
      setSending(null);
      setMessage({ id, ok: result.ok, text: result.ok ? "Reminder sent." : result.message });
      router.refresh();
    });
  };

  if (rows.length === 0) {
    return (
      <Empty
        title="No unfinished applications"
        text="Everyone who started an application has sent it."
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-[64ch] text-[16px] text-ink-soft">
        These founders started but haven&rsquo;t sent their application. Their answers stay private
        until they do.
      </p>
      {off ? <p className="text-ink-soft">{off}</p> : null}
      <ul className="rounded-xl border border-line bg-surface">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-line px-5 py-4 last:border-b-0"
          >
            <div className="min-w-0 flex-[1_1_260px]">
              <strong className="text-[16px] font-semibold">{row.name ?? "Name not given"}</strong>
              <span className="block break-words text-ink-soft">
                {row.email ?? "No email given"}
              </span>
              <span className="block text-ink-soft">{row.phone ?? "No phone given"}</span>
            </div>
            <div className="flex flex-[1_1_240px] flex-col gap-1.5">
              <span>
                {row.lastStep > 0
                  ? `Stopped at step ${row.lastStep} of ${row.totalSteps}: ${row.stepName}`
                  : "No answers saved yet"}
              </span>
              <span
                aria-hidden
                className="grid max-w-[220px] gap-1"
                style={{ gridTemplateColumns: `repeat(${row.totalSteps}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: row.totalSteps }, (_, i) => (
                  <span
                    key={i}
                    className={cn("h-1.5 rounded-full", i < row.lastStep ? "bg-teal" : "bg-line")}
                  />
                ))}
              </span>
              <span className="text-ink-soft">Last saved {row.savedLabel}</span>
            </div>
            <div className="flex flex-col items-start gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={Boolean(off) || row.remindedToday || !row.email || sending === row.id}
                onClick={() => remind(row.id)}
              >
                {row.remindedToday
                  ? "Reminder sent today"
                  : sending === row.id
                    ? "Sending…"
                    : "Email a reminder"}
              </Button>
              {message?.id === row.id ? (
                <span
                  role={message.ok ? "status" : "alert"}
                  className={cn("text-small", message.ok ? "text-ink-soft" : "text-error")}
                >
                  {message.text}
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssignDialog({
  open,
  onOpenChange,
  team,
  count,
  pending,
  onAssign,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: TeamOption[];
  count: number;
  pending: boolean;
  onAssign: (ids: string[]) => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const id = useId();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setChosen([]);
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign reviewers</DialogTitle>
          <DialogDescription>
            Choose who reviews {count === 1 ? "this application" : `these ${count} applications`}.
            Each application needs two reviewers. People who stepped aside are skipped.
          </DialogDescription>
        </DialogHeader>
        <fieldset className="-mx-1 flex max-h-[50vh] flex-col gap-1 overflow-y-auto px-1">
          <legend className="sr-only">Team members</legend>
          {team.map((person) => (
            <label
              key={person.id}
              htmlFor={`${id}-${person.id}`}
              className="flex min-h-11 items-center gap-3"
            >
              <input
                id={`${id}-${person.id}`}
                type="checkbox"
                checked={chosen.includes(person.id)}
                onChange={() =>
                  setChosen(
                    chosen.includes(person.id)
                      ? chosen.filter((x) => x !== person.id)
                      : [...chosen, person.id],
                  )
                }
                className="size-5 accent-teal"
              />
              <span>
                {person.name}
                <span className="text-ink-soft"> · {person.isLead ? "Lead" : "Reviewer"}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <DialogFooter>
          <Button disabled={chosen.length === 0 || pending} onClick={() => onAssign(chosen)}>
            {chosen.length === 0
              ? "Assign"
              : `Assign ${chosen.length === 1 ? "1 person" : `${chosen.length} people`}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
