"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import {
  releaseResults,
  sendRemainingResults,
  type ReleaseResult,
} from "@/app/(admin)/admin/release-actions";
import { Button } from "@/components/ui/button";
import type { ReleaseStatus } from "@/lib/admin/applications";
import type { ListRow } from "@/lib/admin/list";

/*
 * "Release results" (docs/admin-handoff.md, "Decisions and results"; design: "List
 * release results"). Leads only. Disabled while anything is In review or
 * Interview; on release it confirms the counts, emails each founder once, updates
 * their status page and locks every decision.
 */

type Props = {
  programme: "local" | "residency";
  rows: ListRow[];
  release: ReleaseStatus;
  /** False until the team approves the result emails' wording. */
  allowed: boolean;
  /** "2 January" */
  resultsDate: string;
};

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

function outcomes(rows: ListRow[], release: ReleaseStatus) {
  return {
    undecided: rows.filter((r) => r.decision === "in_review" || r.decision === "interview").length,
    ...release.toRelease,
  };
}

function summary(o: ReturnType<typeof outcomes>) {
  return `${o.accepted} accepted, ${o.waitlisted} on the waitlist and ${o.declined} declined`;
}

function resultMessage(result: Extract<ReleaseResult, { ok: true }>) {
  const parts = [`Sent ${plural(result.sent, "result email", "result emails")}.`];
  if (result.left > 0)
    parts.push(
      `${plural(result.left, "email has", "emails have")} not gone out yet: use Send the rest to try again.`,
    );
  return parts.join(" ");
}

export function ReleaseButton({
  open,
  released,
  controls,
  onToggle,
}: {
  open: boolean;
  released: boolean;
  controls: string;
  onToggle: () => void;
}) {
  return (
    <Button
      variant="outline"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className="max-sm:w-full"
    >
      {released ? "Results released" : "Release results"}
    </Button>
  );
}

export function ReleasePanel({
  id,
  programme,
  rows,
  release,
  allowed,
  resultsDate,
  onClose,
}: Props & { id: string; onClose: () => void }) {
  const router = useRouter();
  const headingId = useId();
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const o = outcomes(rows, release);
  const founders = o.accepted + o.waitlisted + o.declined;
  const latest = release.latest;
  const released = latest !== null && release.unreleased === 0 && o.undecided === 0;

  const run = (work: () => Promise<ReleaseResult>) =>
    startTransition(async () => {
      setFailure(null);
      setNotice(null);
      const result = await work();
      setConfirming(false);
      if (result.ok) setNotice(resultMessage(result));
      else setFailure(result.message);
      router.refresh();
    });

  let title: string;
  let body: React.ReactNode;
  let action: React.ReactNode = null;

  if (released && latest) {
    title = `Results released ${latest.releasedAt}`;
    const left = latest.failed + latest.waiting;
    body = (
      <ul className="flex flex-col gap-1 text-ink-soft">
        <li>
          {latest.releasedBy ? `${latest.releasedBy} released them. ` : ""}
          {plural(latest.sent, "email", "emails")} sent.
        </li>
        {latest.failed > 0 ? (
          <li>{plural(latest.failed, "email", "emails")} did not send.</li>
        ) : null}
        {latest.waiting > 0 ? (
          <li>{plural(latest.waiting, "email has", "emails have")} not gone out yet.</li>
        ) : null}
        {latest.noEmail > 0 ? (
          <li>
            {plural(latest.noEmail, "founder has", "founders have")} no email address: call{" "}
            {latest.noEmail === 1 ? "them" : "each one"}. Their application page says so in its
            history.
          </li>
        ) : null}
      </ul>
    );
    if (left > 0)
      action = (
        <Button disabled={pending} onClick={() => run(() => sendRemainingResults(programme))}>
          {pending ? "Sending…" : "Send the rest"}
        </Button>
      );
  } else if (rows.length === 0) {
    title = "No applications yet";
    body = <p className="text-ink-soft">Results go out once applications are in and decided.</p>;
  } else if (o.undecided > 0) {
    title = `${plural(o.undecided, "application still needs", "applications still need")} a decision`;
    body = (
      <p className="text-ink-soft">
        Once every application is decided, this emails every founder together: {summary(o)} so far.
      </p>
    );
    action = (
      <Button disabled aria-describedby={`${id}-why`}>
        Email all founders
      </Button>
    );
  } else if (!allowed) {
    title = "Every application has a decision";
    body = (
      <p id={`${id}-why`} className="text-ink-soft">
        The result emails are drafts until the team approves their wording, so results cannot go out
        yet: {summary(o)}.
      </p>
    );
    action = <Button disabled>Email all founders</Button>;
  } else {
    title = "Every application has a decision";
    body = (
      <p className="text-ink-soft">
        This emails every founder together: {summary(o)}.{" "}
        {o.duplicates > 0
          ? `${plural(o.duplicates, "duplicate gets", "duplicates get")} no email, so each founder hears once. `
          : ""}
        It locks every decision, and each founder&apos;s status page changes to &ldquo;Decision
        made&rdquo;.
      </p>
    );
    action = (
      <Button disabled={pending} onClick={() => setConfirming(true)}>
        Email all founders
      </Button>
    );
  }

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="flex flex-col gap-4 rounded-xl border border-ink-soft/40 bg-surface p-5 sm:p-6"
    >
      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby={`${id}-confirm`}
          aria-describedby={`${id}-confirm-text`}
          className="flex flex-col gap-3"
        >
          <h2 id={headingId} className="sr-only">
            {title}
          </h2>
          <h3 id={`${id}-confirm`} className="font-sans text-[18px] font-semibold">
            Email {plural(founders, "founder", "founders")} now?
          </h3>
          <p id={`${id}-confirm-text`} className="text-ink-soft">
            {summary(o)}. This cannot be undone: every decision locks. Results are planned for{" "}
            {resultsDate}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => run(() => releaseResults(programme))}>
              {pending ? "Sending…" : `Email ${plural(founders, "founder", "founders")}`}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-[680px] flex-col gap-1.5">
            <h2 id={headingId} className="font-sans text-[18px] font-semibold">
              {title}
            </h2>
            {body}
            {o.undecided > 0 && !released ? (
              <p id={`${id}-why`} className="sr-only">
                Email all founders is off until every application is decided.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            <Button variant="outline" onClick={onClose} disabled={pending}>
              Close
            </Button>
            {action}
          </div>
        </div>
      )}
      <div aria-live="polite" className="empty:-mt-4">
        {pending ? <p className="text-ink-soft">Sending results. Keep this page open.</p> : null}
        {notice ? <p role="status">{notice}</p> : null}
      </div>
      {failure ? (
        <p role="alert" className="text-error">
          {failure}
        </p>
      ) : null}
    </section>
  );
}
