"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { setDecisions, type DecisionChange } from "@/app/(admin)/admin/list-actions";
import { saveReviewDraft, stepAside, submitReview } from "@/app/(admin)/admin/review-actions";
import { Button } from "@/components/ui/button";
import { decisionLabels } from "@/lib/admin/list";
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
  const [editing, setEditing] = useState(false);
  const reviewing =
    data.assignment === "active" && (!data.mine.submitted || editing) && !data.decision.released;

  return (
    <div className="flex flex-col gap-5">
      {reviewing ? (
        <ReviewForm data={data} onDone={() => setEditing(false)} changing={data.mine.submitted} />
      ) : null}

      {!reviewing && data.assignment === "stepped-aside" ? (
        <div className={card}>
          <h2 className="font-sans text-[18px] font-semibold">You stepped aside</h2>
          <p className="text-ink-soft">A lead will ask someone else to review this application.</p>
        </div>
      ) : null}

      {!reviewing && data.assignment === "none" && !data.canSeeScores ? (
        <div className={card}>
          <h2 className="font-sans text-[18px] font-semibold">Not assigned to you</h2>
          <p className="text-ink-soft">
            A lead can assign it to you. Scores stay hidden until then.
          </p>
        </div>
      ) : null}

      {data.canSeeScores && !reviewing ? (
        <TeamReviews
          data={data}
          onChange={
            data.mine.submitted && data.assignment === "active" && !data.decision.released
              ? () => setEditing(true)
              : null
          }
        />
      ) : null}

      {data.isLead && data.canSeeScores && !reviewing ? <Decision data={data} /> : null}

      {!reviewing || data.mine.submitted ? (
        data.queue.nextId ? (
          <Button asChild className="w-full">
            <Link href={`/admin/applications/${data.queue.nextId}`}>Next application</Link>
          </Button>
        ) : (
          <Button asChild variant="outline" className="w-full">
            <Link href="/admin">Back to all applications</Link>
          </Button>
        )
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

function ReviewForm({
  data,
  onDone,
  changing,
}: {
  data: ReviewPanelData;
  onDone: () => void;
  changing: boolean;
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
  const missing = missingAnswers(review);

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

  const leave = () =>
    startTransition(async () => {
      setFailure(null);
      const result = await stepAside({ applicationId: data.applicationId, reason });
      if (!result.ok) setFailure(result.message);
      router.refresh();
    });

  return (
    <section id="review" aria-labelledby="your-review" className={card}>
      <div className="flex flex-col gap-1">
        <h2 id="your-review" className="font-sans text-[18px] font-semibold">
          {changing ? "Change your review" : "Your review"}
        </h2>
        <p className="text-small text-ink-soft">
          {changing
            ? "Your changes replace your review when you save them."
            : "Other reviews and the team score stay hidden until you submit yours."}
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
        {changing ? (
          <button
            type="button"
            onClick={onDone}
            className="min-h-11 self-start font-medium text-teal"
          >
            Cancel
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
                Leads see your reason. You won&rsquo;t be assigned this application again.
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

function TeamReviews({ data, onChange }: { data: ReviewPanelData; onChange: (() => void) | null }) {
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
        <p className="text-ink-soft">No reviews submitted yet.</p>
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
      {data.waitingFor.length > 0 ? (
        <p className="text-ink-soft">
          Waiting for {data.waitingFor.join(" and ")}&rsquo;s review
          {data.waitingFor.length > 1 ? "s" : ""}.
        </p>
      ) : null}
      {onChange ? (
        <button
          type="button"
          onClick={onChange}
          className="min-h-11 self-start font-medium text-teal underline-offset-4 hover:underline"
        >
          Change my review
        </button>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------

const MOVES: { status: DecisionChange["status"]; label: string }[] = [
  { status: "accepted", label: "Accept" },
  { status: "interview", label: "Interview" },
  { status: "waitlisted", label: "Waitlist" },
  { status: "declined", label: "Decline" },
];

function Decision({ data }: { data: ReviewPanelData }) {
  const router = useRouter();
  const [asking, setAsking] = useState<DecisionChange["status"] | null>(null);
  const [previous, setPrevious] = useState<DecisionChange["status"] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const results = withoutYear(data.resultsDate);
  const status = data.decision.status;
  const business = data.business ?? "this application";

  const decide = (next: DecisionChange["status"]) =>
    startTransition(async () => {
      setFailure(null);
      const result = await setDecisions([{ id: data.applicationId, status: next }]);
      if (!result.ok) setFailure(result.message);
      else {
        setPrevious(result.previous[0]?.status ?? "in_review");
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
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => decide(previous && previous !== status ? previous : "in_review")}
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
          <div className="grid grid-cols-2 gap-2">
            {MOVES.map((m) => (
              <button
                key={m.status}
                type="button"
                onClick={() => setAsking(m.status)}
                className={choice(false)}
              >
                {m.label}
              </button>
            ))}
          </div>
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
