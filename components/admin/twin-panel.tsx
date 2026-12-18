"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  keepApplication,
  undoDuplicate,
  type DecisionChange,
} from "@/app/(admin)/admin/list-actions";
import { StatusChip } from "@/components/admin/status-chip";
import type { TwinView } from "@/lib/admin/application";

/**
 * Applied twice: compare the founder's other application, and (leads) keep this
 * one, which marks the other as a duplicate. It leaves the queue, needs no
 * decision and keeps its data; Undo puts it back.
 */
export function TwinPanel({
  currentId,
  twin,
  isLead,
}: {
  currentId: string;
  twin: TwinView;
  isLead: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(twin.marked === null);
  const [previous, setPrevious] = useState<DecisionChange["status"]>("in_review");
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const keep = () =>
    startTransition(async () => {
      setFailure(null);
      const result = await keepApplication({ keep: currentId, duplicate: twin.id });
      if (!result.ok) setFailure(result.message);
      else setPrevious(result.previous);
      router.refresh();
    });

  const undo = (id: string) =>
    startTransition(async () => {
      setFailure(null);
      const result = await undoDuplicate({ id, previous });
      if (!result.ok) setFailure(result.message);
      router.refresh();
    });

  const other = twin.business ?? "the other application";
  return (
    <div className="flex flex-col gap-3 border-t border-[#ecd9b0] pt-4">
      {twin.marked === "kept-here" ? (
        <p role="status">
          You kept this one. <strong className="font-semibold">{other}</strong> is marked as its
          duplicate, so it has left the queue.
        </p>
      ) : twin.marked === "kept-there" ? (
        <p role="status">
          This application is marked as a duplicate of{" "}
          <Link
            href={`/admin/applications/${twin.id}`}
            className="font-semibold text-teal underline underline-offset-4"
          >
            {other}
          </Link>
          , so it has left the queue.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="min-h-11 rounded-button border border-ink-soft px-4 font-medium hover:bg-surface"
        >
          {open ? "Hide the other application" : "Show the other application"}
        </button>
        {isLead && twin.marked === null ? (
          <button
            type="button"
            disabled={pending}
            onClick={keep}
            className="min-h-11 rounded-button bg-wine px-4 font-medium text-paper hover:bg-wine/90 disabled:opacity-60"
          >
            Keep this one
          </button>
        ) : null}
        {isLead && twin.marked !== null ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => undo(twin.marked === "kept-here" ? twin.id : currentId)}
            className="min-h-11 rounded-button border border-ink-soft px-4 font-medium hover:bg-surface disabled:opacity-60"
          >
            Undo
          </button>
        ) : null}
      </div>
      {failure ? (
        <p role="alert" className="font-medium text-error">
          {failure}
        </p>
      ) : null}
      {open ? (
        <div className="flex flex-col gap-3 rounded-[10px] border border-[#ecd9b0] bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/admin/applications/${twin.id}`}
              className="font-semibold text-teal underline underline-offset-4"
            >
              Open the other application
            </Link>
            <StatusChip status={twin.decision} />
          </div>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,200px)_1fr]">
            {twin.rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-small text-ink-soft">{row.label}</dt>
                <dd className={row.value ? "break-words whitespace-pre-line" : "text-ink-soft"}>
                  {row.value ?? "Not given"}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
