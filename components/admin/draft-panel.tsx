"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { sendReminder } from "@/app/(admin)/admin/list-actions";
import { Button } from "@/components/ui/button";
import type { DraftProgress } from "@/lib/admin/list";
import { cn } from "@/lib/utils";

/*
 * What a draft shows where a sent application shows its reviews: how far the
 * founder got, and a reminder to send. Shared by the list and the application page.
 */

export function DraftProgressView({ draft }: { draft: DraftProgress }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <span>
        {draft.lastStep > 0
          ? `Stopped at step ${draft.lastStep} of ${draft.totalSteps}: ${draft.stepName}`
          : "No answers saved yet"}
      </span>
      <span
        aria-hidden
        className="grid max-w-[220px] gap-1"
        style={{ gridTemplateColumns: `repeat(${draft.totalSteps}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: draft.totalSteps }, (_, i) => (
          <span
            key={i}
            className={cn("h-1.5 rounded-full", i < draft.lastStep ? "bg-teal" : "bg-line")}
          />
        ))}
      </span>
    </div>
  );
}

export function ReminderButton({
  id,
  draft,
  off,
}: {
  id: string;
  draft: DraftProgress;
  /** Why reminders are off, or null when they can be sent. */
  off: string | null;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [sending, startTransition] = useTransition();
  if (draft.reminder === null) return null;
  if (draft.reminder === "no-email") {
    return <span className="text-small text-ink-soft">No email given</span>;
  }

  const remind = () =>
    startTransition(async () => {
      const result = await sendReminder(id);
      setMessage({ ok: result.ok, text: result.ok ? "Reminder sent." : result.message });
      router.refresh();
    });

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="outline"
        size="sm"
        disabled={off !== null || draft.reminder === "sent-today" || sending}
        onClick={remind}
      >
        {draft.reminder === "sent-today"
          ? "Reminder sent today"
          : sending
            ? "Sending…"
            : "Email a reminder"}
      </Button>
      {message ? (
        <span
          role={message.ok ? "status" : "alert"}
          className={cn("text-small", message.ok ? "text-ink-soft" : "text-error")}
        >
          {message.text}
        </span>
      ) : null}
    </div>
  );
}

/** The application page's side panel while the founder has not sent it. */
export function DraftPanel({
  id,
  draft,
  off,
}: {
  id: string;
  draft: DraftProgress;
  off: string | null;
}) {
  return (
    <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-sans text-[18px] font-semibold">Not sent yet</h2>
      <p className="text-ink-soft">
        The founder can still change these answers. You can review it once they send it.
      </p>
      <DraftProgressView draft={draft} />
      <span className="text-ink-soft">Last saved {draft.savedLabel}</span>
      <ReminderButton id={id} draft={draft} off={off} />
      {off && draft.reminder === "ready" ? <p className="text-small text-ink-soft">{off}</p> : null}
    </div>
  );
}
