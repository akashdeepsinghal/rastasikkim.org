import { Tbc } from "@/components/site/fact";
import { facts, factText, isTbc, type TextFactKey } from "@/content/facts";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const facilityStatuses = ["Live", "Being built", "Planned"] as const;
export type FacilityStatus = (typeof facilityStatuses)[number];

const styles: Record<FacilityStatus, string> = {
  Live: "bg-saffron text-ink",
  "Being built": "border border-ink-soft/50 bg-cream text-ink",
  Planned: "border border-dashed border-ink-soft/70 bg-paper text-ink-soft",
};

function isStatus(value: string): value is FacilityStatus {
  return (facilityStatuses as readonly string[]).includes(value);
}

/** A Live / Being built / Planned pill from a facility fact, or a TBC marker. */
export function StatusTag({ k }: { k: TextFactKey }) {
  const value = factText(k);
  if (isTbc(value) || !isStatus(value)) return <Tbc>{value}</Tbc>;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-0.5 text-small font-medium",
        styles[value],
      )}
    >
      {value}
    </span>
  );
}

/** "Last updated" date for a facility (CLAUDE.md: every Rey facility carries one). */
export function LastUpdated({ k }: { k: TextFactKey }) {
  return <span className="text-small text-ink-soft">Last updated {formatDate(facts[k].asOf)}</span>;
}
