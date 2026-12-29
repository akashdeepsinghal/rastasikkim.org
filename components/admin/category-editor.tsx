"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import { setCategories } from "@/app/(admin)/admin/list-actions";
import { MultiFilter } from "@/components/admin/multi-filter";
import { MAX_SECTORS, SECTORS, SEGMENTS, type Categories } from "@/lib/admin/categories";
import { cn } from "@/lib/utils";

const sectorChoices = SECTORS.map((o) => [o.value, o.label] as const);
const segmentChoices = SEGMENTS.map((o) => [o.value, o.label] as const);
const trigger =
  "h-11 w-full max-w-[440px] rounded-button border border-ink-soft bg-surface px-3 text-app text-ink focus-visible:border-teal";

const term = "text-small text-ink-soft sm:pt-3";

/**
 * What the business does and who it sells to, as rows of the "About the business" list.
 * Anyone on the team sets it; it saves at once.
 */
export function CategoryEditor({ id, categories }: { id: string; categories: Categories }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  // Shows the choice while it saves, and goes back if it fails.
  const [chosen, setChosen] = useOptimistic(categories);

  const save = (patch: Partial<Categories>) =>
    startTransition(async () => {
      const next = { ...chosen, ...patch };
      setMessage(null);
      setChosen(next);
      const result = await setCategories({ id, ...next });
      setMessage(result.ok ? { ok: true, text: "Saved." } : { ok: false, text: result.message });
      router.refresh();
    });

  const failed = message && !message.ok;
  return (
    <>
      <div className="contents">
        <dt className={term}>Sector</dt>
        <dd className="min-w-0">
          <MultiFilter
            label="Sector"
            any="Not set"
            options={sectorChoices}
            chosen={chosen.sectors}
            max={MAX_SECTORS}
            onChange={(sectors) => save({ sectors })}
            className={trigger}
          />
        </dd>
      </div>
      <div className="contents">
        <dt className={term}>Segment</dt>
        <dd className="flex min-w-0 flex-col gap-2">
          <MultiFilter
            label="Segment"
            any="Not set"
            options={segmentChoices}
            chosen={chosen.segments}
            onChange={(segments) => save({ segments })}
            className={trigger}
          />
          <p
            role={failed ? "alert" : "status"}
            className={cn("text-small", failed ? "font-medium text-error" : "text-ink-soft")}
          >
            {pending
              ? "Saving…"
              : (message?.text ?? "One sector is best. Add another only if needed.")}
          </p>
        </dd>
      </div>
    </>
  );
}
