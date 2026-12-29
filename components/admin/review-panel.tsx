"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useOptimistic, useRef, useState, useTransition } from "react";

import { setAssignees, setDecisions, type DecisionChange } from "@/app/(admin)/admin/list-actions";
import { saveReviewDraft, stepAside, submitReview } from "@/app/(admin)/admin/review-actions";
import { Button } from "@/components/ui/button";
import { decisionLabels, isUndecided } from "@/lib/admin/list";
import {
  CRITERIA,
  missingAnswers,
  RECOMMENDATIONS,
  recommendationLabel,
  type ReviewDraft,
} from "@/lib/admin/review";
import type { ReviewPanelData } from "@/lib/admin/review-panel";
import { withoutYear } from "@/lib/format";
import { cn } from "@/lib/utils";

const card = "flex flex-col gap-5 rounded-xl border border-line bg-surface p-5 sm:p-6";
const choice = (on: boolean) =>
  cn(
    "min-h-11 rounded-button border font-medium transition-colors duration-150",
    on ? "border-ink bg-ink text-paper" : "border-[#cfc4b2] bg-paper hover:bg-cream",
  );

export function ReviewPanel({ data }: { data: ReviewPanelData }) {
  const [open, setOpen] = useState(false);
  // Reviewers start on the form. Leads start on the team's reviews and the decision,
  // since one review is enough, and open the form when they want to add theirs.
  const reviewing = data.canReview && (open || (!data.isLead && !data.mine.submitted));

  return (
    <div className="flex flex-col gap-5">
      {data.decision.status === "duplicate" ? null : <AssignedTo data={data} />}

      {reviewing ? (
        <ReviewForm
          data={data}
          onDone={() => setOpen(false)}
          changing={data.mine.submitted}
          opened={open}
        />
      ) : null}

      {data.steppedAside ? (
        <div className={card}>
          <h2 className="font-sans text-[18px] font-semibold">You stepped aside</h2>
          <p className="text-ink-soft">Someone else on the team will review this application.</p>
        </div>
      ) : null}

      {data.canSeeScores && !reviewing ? (
        <TeamReviews data={data} onReview={data.canReview ? () => setOpen(true) : null} />
      ) : null}

      {data.isLead && data.canSeeScores && !reviewing ? <Decision data={data} /> : null}

      {data.nextId ? (
        <Button asChild variant={reviewing ? "outline" : "primary"} className="w-full">
          <Link href={`/admin/applications/${data.nextId}`}>Next application</Link>
        </Button>
      ) : !reviewing ? (
        <Button asChild variant="outline" className="w-full">
          <Link href="/admin">Back to all applications</Link>
        </Button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

/** The one person looking after it. Leads choose; it saves at once. */
function AssignedTo({ data }: { data: ReviewPanelData }) {
  const router = useRouter();
  const id = useId();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const { assignee, team } = data;
  // Shows the choice while it saves, and goes back if it fails.
  const [chosen, setChosen] = useOptimistic(assignee?.id ?? "");

  if (!team) {
    return assignee ? (
      <p className={assignee.me ? "font-medium text-wine" : "text-ink-soft"}>
        Assigned to {assignee.me ? "you" : assignee.name}
      </p>
    ) : null;
  }

  const assign = (assigneeId: string | null) =>
    startTransition(async () => {
      setMessage(null);
      setChosen(assigneeId ?? "");
      const result = await setAssignees([{ id: data.applicationId, assigneeId }]);
      setMessage(
        !result.ok
          ? { ok: false, text: result.message }
          : result.skipped > 0
            ? { ok: false, text: "They stepped aside from this application. Choose someone else." }
            : { ok: true, text: "Saved." },
      );
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="shrink-0 font-medium">
          Assigned to
        </label>
        <select
          id={id}
          value={chosen}
          disabled={pending}
          onChange={(e) => assign(e.target.value || null)}
          // No width of its own, so a long name cannot stretch the page on a phone.
          className="h-11 w-0 flex-1 select-chevron rounded-button border border-ink-soft bg-surface pr-9 pl-3 text-app text-ink focus-visible:border-teal"
        >
          <option value="">Nobody</option>
          {team.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.me ? " (you)" : ""}
            </option>
          ))}
        </select>
      </div>
      <p
        role={message && !message.ok ? "alert" : "status"}
        className={cn(
          "text-small empty:hidden",
          message && !message.ok ? "font-medium text-error" : "text-ink-soft",
        )}
      >
        {pending ? "Saving…" : message?.text}
      </p>
    </div>
  );
}

function ReviewForm({
  data,
  onDone,
  changing,
  opened,
}: {
  data: ReviewPanelData;
  onDone: () => void;
  changing: boolean;
  /** Opened with a button, so it can be closed again. */
  opened: boolean;
}) {
  const router = useRouter();
  const ids = { notes: useId(), reason: useId(), error: useId() };
  const [review, setReview] = useState<ReviewDraft>({
    founder: data.mine.founder,
    business: data.mine.business,
    fit: data.mine.fit,
    recommendation: data.mine.recommendation,
    notes: data.mine.notes,
  });
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [failure, setFailure] = useState<string | null>(null);
  const [asideOpen, setAsideOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const section = useRef<HTMLElement>(null);
  const missing = missingAnswers(review);
  const teammates = data.reviewsDone - (data.mine.submitted ? 1 : 0);

  // The button that opened the form has gone, so move the keyboard's place to the form.
  useEffect(() => {
    if (opened) section.current?.focus();
  }, [opened]);

  // Drafts save as you go (not when changing a submitted review: that saves on Submit).
  const change = (patch: Partial<ReviewDraft>) => {
    const next = { ...review, ...patch };
    setReview(next);
    if (changing) return;
    if (timer.current) clearTimeout(timer.current);
    setSaved("saving");
    timer.current = setTimeout(async () => {
      const result = await saveReviewDraft({ applicationId: data.applicationId, ...next });
      setSaved(result.ok ? "saved" : "error");
      if (!result.ok) setFailure(result.message);
    }, 700);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const submit = () =>
    startTransition(async () => {
      setFailure(null);
      if (timer.current) clearTimeout(timer.current);
      const result = await submitReview({ applicationId: data.applicationId, ...review });
      if (!result.ok) {
        setFailure(result.message);
        return;
      }
      onDone();
      router.refresh();
    });

  /** Closes the form. A draft still waiting to save is saved first. */
  const close = () =>
    startTransition(async () => {
      if (!changing && timer.current) {
        clearTimeout(timer.current);
        const result = await saveReviewDraft({ applicationId: data.applicationId, ...review });
        if (!result.ok) {
          setSaved("error");
          setFailure(result.message);
          return;
        }
      }
      onDone();
      router.refresh();
    });

  const leave = () =>
    startTransition(async () => {
      setFailure(null);
      const result = await stepAside({ applicationId: data.applicationId, reason });
      if (!result.ok) setFailure(result.message);
      router.refresh();
    });

  return (
    <section
      ref={section}
      id="review"
      tabIndex={-1}
      aria-labelledby="your-review"
      className={cn(card, "outline-none")}
    >
      <div className="flex flex-col gap-1">
        <h2 id="your-review" className="font-sans text-[18px] font-semibold">
          {changing ? "Change your review" : "Your review"}
        </h2>
        <p className="text-small text-ink-soft">
          {changing
            ? "Your changes replace your review when you save them."
            : data.isLead
              ? "One review is enough for a decision. More are welcome."
              : teammates > 0
                ? `${teammates === 1 ? "A teammate has" : `${teammates} teammates have`} reviewed this, so yours is optional. Other reviews and the team score stay hidden until you submit yours.`
                : "One review is enough. Other reviews and the team score stay hidden until you submit yours."}
        </p>
      </div>

      {CRITERIA.map((criterion) => {
        const value = review[criterion.key];
        return (
          <div
            key={criterion.key}
            role="group"
            aria-label={criterion.name}
            className="flex flex-col gap-2"
          >
            <p>
              <strong className="font-semibold">{criterion.name}.</strong> {criterion.ask}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {criterion.scale.map((hint, i) => (
                <button
                  key={hint}
                  type="button"
                  aria-pressed={value === i + 1}
                  aria-label={`${i + 1}: ${hint}`}
                  onClick={() => change({ [criterion.key]: i + 1 })}
                  className={choice(value === i + 1)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="text-small text-ink-soft" aria-live="polite">
              {value ? `${value}: ${criterion.scale[value - 1]}` : "1 is low, 4 is high"}
            </p>
          </div>
        );
      })}

      <div role="group" aria-label="What should happen next" className="flex flex-col gap-2">
        <p className="font-semibold">What should happen next?</p>
        <div className="grid grid-cols-3 gap-2">
          {RECOMMENDATIONS.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={review.recommendation === r.value}
              onClick={() => change({ recommendation: r.value })}
              className={choice(review.recommendation === r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={ids.notes} className="font-semibold">
          Why?
        </label>
        <textarea
          id={ids.notes}
          rows={3}
          value={review.notes}
          onChange={(e) => change({ notes: e.target.value })}
          placeholder="One or two lines the team can act on"
          className="rounded-button border border-ink-soft bg-paper px-3 py-2.5 text-[16px] focus-visible:border-teal"
        />
      </div>

      {failure ? (
        <p id={ids.error} role="alert" className="font-medium text-error">
          {failure}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button onClick={submit} disabled={missing > 0 || pending} className="w-full">
          {pending ? "Submitting…" : changing ? "Save changes" : "Submit review"}
        </Button>
        <p className="text-small text-ink-soft" aria-live="polite">
          {missing > 0
            ? `${missing} ${missing === 1 ? "answer" : "answers"} left`
            : changing
              ? "You can still change it until results go out."
              : "You can change it later."}
          {!changing && saved === "saving" ? " Saving…" : null}
          {!changing && saved === "saved" ? " Draft saved." : null}
        </p>
        {opened ? (
          <button
            type="button"
            disabled={pending}
            onClick={close}
            className="min-h-11 self-start font-medium text-teal"
          >
            {changing ? "Cancel" : "Close"}
          </button>
        ) : null}
      </div>

      {!changing ? (
        <div className="border-t border-line pt-4">
          {asideOpen ? (
            <div className="flex flex-col gap-2">
              <label htmlFor={ids.reason} className="font-semibold">
                Why should someone else review this?
              </label>
              <textarea
                id={ids.reason}
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="For example: a cousin, or a founder I mentor"
                className="rounded-button border border-ink-soft bg-paper px-3 py-2.5 text-[16px] focus-visible:border-teal"
              />
              <p className="text-small text-ink-soft">
                Leads see your reason. You won&rsquo;t be able to review this application.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!reason.trim() || pending}
                  onClick={leave}
                >
                  Step aside
                </Button>
                <button
                  type="button"
                  onClick={() => setAsideOpen(false)}
                  className="min-h-11 px-2 font-medium text-teal"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              aria-expanded={asideOpen}
              onClick={() => setAsideOpen(true)}
              className="min-h-11 font-medium text-teal underline-offset-4 hover:underline"
            >
              I know this founder
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------

function TeamReviews({ data, onReview }: { data: ReviewPanelData; onReview: (() => void) | null }) {
  return (
    <section aria-labelledby="team-reviews" className={card}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="team-reviews" className="font-sans text-[18px] font-semibold">
          Team reviews
        </h2>
        {data.average !== null ? (
          <span className="text-ink-soft tabular-nums">
            <strong className="text-[22px] font-semibold text-ink">
              {data.average.toFixed(1)}
            </strong>{" "}
            out of 4
          </span>
        ) : null}
      </div>
      {data.reviews.length === 0 ? (
        <p className="text-ink-soft">No reviews yet. One is enough.</p>
      ) : null}
      {data.reviews.map((r) => (
        <div
          key={r.reviewerId}
          className="flex flex-col gap-1.5 border-t border-line pt-3 first-of-type:border-t-0 first-of-type:pt-0"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="font-semibold">{r.name}</strong>
            <span className="text-small font-medium text-ink-soft">
              {recommendationLabel(r.recommendation)}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-4 text-small text-ink-soft tabular-nums">
            {CRITERIA.map((c) => (
              <span key={c.key}>
                {c.name} <strong className="text-ink">{r[c.key]}</strong>
              </span>
            ))}
          </div>
          {r.notes ? <p className="break-words whitespace-pre-line">{r.notes}</p> : null}
        </div>
      ))}
      {onReview ? (
        <button
          type="button"
          onClick={onReview}
          className="min-h-11 self-start font-medium text-teal underline-offset-4 hover:underline"
        >
          {data.mine.submitted
            ? "Change my review"
            : data.mine.started
              ? "Continue my review"
              : "Add my review"}
        </button>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------

const MOVES: { status: DecisionChange["status"]; label: string }[] = [
  { status: "accepted", label: "Accept" },
  { status: "shortlisted", label: "Shortlist" },
  { status: "interview", label: "Interview" },
  { status: "waitlisted", label: "Waitlist" },
  { status: "declined", label: "Decline" },
];

/** Two to a row; the first takes a whole row when the number is odd. */
function Moves({
  moves,
  onChoose,
}: {
  moves: typeof MOVES;
  onChoose: (status: DecisionChange["status"]) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {moves.map((m, i) => (
        <button
          key={m.status}
          type="button"
          onClick={() => onChoose(m.status)}
          className={cn(choice(false), i === 0 && moves.length % 2 === 1 && "col-span-2")}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

function Decision({ data }: { data: ReviewPanelData }) {
  const router = useRouter();
  const [asking, setAsking] = useState<DecisionChange["status"] | null>(null);
  const [previous, setPrevious] = useState<DecisionChange["status"] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const results = withoutYear(data.resultsDate);
  const status = data.decision.status;
  const business = data.business ?? "this application";

  // Interview and Shortlisted are steps on the way, so the next one is offered beside Undo.
  const moves = MOVES.filter((m) => m.status !== status);

  const decide = (next: DecisionChange["status"], undo = false) =>
    startTransition(async () => {
      setFailure(null);
      const result = await setDecisions([{ id: data.applicationId, status: next }]);
      if (!result.ok) setFailure(result.message);
      else {
        // After an undo, a second one goes back to In review, not to what was just undone.
        setPrevious(undo ? null : (result.previous[0]?.status ?? "in_review"));
        setAsking(null);
      }
      router.refresh();
    });

  if (status === "duplicate") {
    return (
      <section aria-labelledby="decision" className={card}>
        <h2 id="decision" className="font-sans text-[18px] font-semibold">
          Marked as a duplicate
        </h2>
        <p className="text-ink-soft">
          It needs no decision. The founder gets one result, for the application you kept.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="decision" className={card}>
      {data.decision.released ? (
        <>
          <h2 id="decision" className="font-sans text-[18px] font-semibold">
            {decisionLabels[status]}
          </h2>
          <p className="text-ink-soft">Results have been released, so this decision is final.</p>
        </>
      ) : asking ? (
        <div
          role="alertdialog"
          aria-labelledby="confirm-decision"
          aria-describedby="confirm-text"
          className="flex flex-col gap-3"
        >
          <h2 id="confirm-decision" className="font-sans text-[18px] font-semibold">
            {MOVES.find((m) => m.status === asking)?.label === "Interview"
              ? "Move to interview:"
              : MOVES.find((m) => m.status === asking)?.label}{" "}
            {business}?
          </h2>
          <p id="confirm-text" className="text-ink-soft">
            {asking === "accepted"
              ? `This takes place ${data.places.accepted + 1} of ${data.places.total} in the cohort. `
              : ""}
            Founders hear nothing until results go out on {results}.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending} onClick={() => decide(asking)}>
              {asking === "interview"
                ? "Move to interview"
                : MOVES.find((m) => m.status === asking)?.label}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setAsking(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : status !== "in_review" ? (
        <div role="status" className="flex flex-col gap-3">
          <h2 id="decision" className="font-sans text-[18px] font-semibold">
            {decisionLabels[status]}
          </h2>
          <p className="text-ink-soft">
            Only the team can see this until results go out on {results}.
          </p>
          {isUndecided(status) ? <Moves moves={moves} onChoose={setAsking} /> : null}
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => decide(previous && previous !== status ? previous : "in_review", true)}
          >
            Undo decision
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <h2 id="decision" className="font-sans text-[18px] font-semibold">
              Decision
            </h2>
            <p className="text-small text-ink-soft">
              Founders hear nothing until you release results on {results}.
            </p>
          </div>
          <Moves moves={moves} onChoose={setAsking} />
        </>
      )}
      {failure ? (
        <p role="alert" className="font-medium text-error">
          {failure}
        </p>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------

/** Phones: a button that jumps to the review form, hidden once the form is on screen. */
export function ScoreButton() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const form = document.getElementById("review");
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry?.isIntersecting), {
      threshold: 0.1,
    });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);
  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 p-3 min-[1080px]:hidden">
      <Button asChild className="w-full">
        <a href="#review">Score this application</a>
      </Button>
    </div>
  );
}
