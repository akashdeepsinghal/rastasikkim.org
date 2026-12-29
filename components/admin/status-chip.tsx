import { statusLabels, type RowStatus } from "@/lib/admin/list";
import { cn } from "@/lib/utils";

// Colours from the design; the label always says the status in words too.
const chip: Record<RowStatus, string> = {
  in_review: "bg-cream text-ink",
  interview: "bg-[#f6dfae] text-[#4d2f00]",
  shortlisted: "bg-[#ecd0cb] text-wine",
  accepted: "bg-wine text-paper",
  waitlisted: "bg-[#d5e5e5] text-[#1b4a4d]",
  declined: "bg-line text-[#4a423d]",
  duplicate: "border border-line bg-paper text-ink-soft",
  draft: "border border-dashed border-ink-soft bg-paper text-ink-soft",
};

export function StatusChip({ status }: { status: RowStatus }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-[26px] items-center rounded-full px-2.5 text-small font-medium whitespace-nowrap",
        chip[status],
      )}
    >
      {statusLabels[status]}
    </span>
  );
}
