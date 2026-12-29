import type { Tab } from "@/lib/admin/list";
import { cn } from "@/lib/utils";

type Props = {
  applications: number;
  /** Sent applications still in review. */
  inReview: number;
  /** Leads only; null for reviewers, who never see drafts. */
  drafts: number | null;
  interview: number;
  shortlisted: number;
  accepted: number;
  /** Places in the cohort; null for a programme without a set number. */
  places: number | null;
  /** Shows the applications a tile counts. */
  onOpen: (tab: Tab) => void;
};

/**
 * Where everyone is, in the order founders move: applications (plus drafts not sent
 * yet), then interview, then shortlisted, then accepted. A later stage takes its status colour (the
 * same as its chip and the places bar) once someone reaches it.
 */
export function Journey({
  applications,
  inReview,
  drafts,
  interview,
  shortlisted,
  accepted,
  places,
  onOpen,
}: Props) {
  return (
    <section
      aria-label="Application journey"
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2 min-[761px]:gap-3",
        drafts === null
          ? "min-[961px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]"
          : "min-[961px]:grid-cols-[minmax(0,2fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]",
      )}
    >
      <div className="relative col-span-3 flex min-[961px]:col-span-1">
        <Tile
          count={applications}
          label={applications === 1 ? "Application" : "Applications"}
          note={inReview > 0 ? `${inReview} still in review` : "None waiting for review"}
          onClick={() => onOpen("all")}
          className={cn(
            "border-line bg-surface",
            drafts !== null && "basis-1/2 rounded-r-none border-r-0",
          )}
        />
        {drafts !== null ? (
          <>
            <Tile
              count={drafts}
              label={drafts === 1 ? "Draft" : "Drafts"}
              note="Started, not sent yet"
              onClick={() => onOpen("draft")}
              className="basis-1/2 rounded-l-none border-dashed border-ink-soft/50 bg-paper pl-7"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-1/2 grid size-8 -translate-1/2 place-items-center rounded-full border border-line bg-paper text-ink-soft"
            >
              <Icon path="M8 3v10M3 8h10" />
            </span>
          </>
        ) : null}
      </div>
      <Arrow className="col-span-3 rotate-90 min-[961px]:col-span-1 min-[961px]:rotate-0" />
      <Tile
        count={interview}
        label="Interview"
        note={interview > 0 ? "In this round now" : "No one in this round"}
        onClick={() => onOpen("interview")}
        className={
          interview > 0 ? "border-[#f6dfae] bg-[#f6dfae] text-[#4d2f00]" : "border-line bg-surface"
        }
      />
      <Arrow />
      <Tile
        count={shortlisted}
        label="Shortlisted"
        note={shortlisted > 0 ? "One step from accepted" : "No one yet"}
        onClick={() => onOpen("shortlisted")}
        className={
          shortlisted > 0 ? "border-[#ecd0cb] bg-[#ecd0cb] text-wine" : "border-line bg-surface"
        }
      />
      <Arrow className="col-span-3 rotate-90 min-[961px]:col-span-1 min-[961px]:rotate-0" />
      <Tile
        count={accepted}
        label="Accepted"
        note={
          places !== null
            ? `${Math.max(places - accepted, 0)} of ${places} places open`
            : accepted > 0
              ? "Chosen so far"
              : "No one yet"
        }
        onClick={() => onOpen("accepted")}
        className={cn(
          "col-span-3 min-[961px]:col-span-1",
          accepted > 0 ? "border-wine bg-wine text-paper" : "border-line bg-surface",
        )}
      />
    </section>
  );
}

function Tile({
  count,
  label,
  note,
  onClick,
  className,
}: {
  count: number;
  label: string;
  note: string;
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex min-w-0 flex-1 flex-col items-start rounded-[10px] border p-4 text-left focus-visible:z-10 min-[761px]:px-6 min-[761px]:py-5",
        className,
      )}
    >
      <span className="font-heading text-[36px] leading-none font-medium tabular-nums min-[761px]:text-[44px]">
        {count}
      </span>{" "}
      <span className="mt-2.5 text-[16px] font-semibold underline-offset-4 group-hover:underline">
        {label}
      </span>{" "}
      <span className="mt-0.5 text-small">{note}</span>
    </button>
  );
}

function Arrow({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("place-self-center text-ink-soft", className)}>
      <Icon path="M2 8h12M9 3l5 5-5 5" />
    </span>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
