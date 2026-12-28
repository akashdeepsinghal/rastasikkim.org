/*
 * Scoring (docs/admin-handoff.md, "Scoring"). Anyone on the team can review an
 * application, and one review is enough. Each review gives three scores from 1 to 4,
 * a recommendation and a note, all required.
 * Pure: shared by the review panel and the server, and unit-tested.
 */

export const CRITERIA = [
  {
    key: "founder",
    name: "Founder",
    ask: "Do they know their business and push it forward?",
    scale: [
      "Little effort shown so far",
      "Some effort, few specifics",
      "Clear effort, with specifics",
      "Exceptional drive, proven by what they have done",
    ],
  },
  {
    key: "business",
    name: "Business",
    ask: "Is it clear what they sell and who buys it?",
    scale: [
      "Unclear what is sold, or to whom",
      "Clear idea, no regular buyers yet",
      "Clear offer with real buyers",
      "Repeat buyers and room to grow",
    ],
  },
  {
    key: "fit",
    name: "Fit",
    ask: "Can our help move this forward during the programme?",
    scale: [
      "Needs something we do not offer",
      "We can help, but the goal is vague",
      "Clear goal that our desks can support",
      "Specific goal, at exactly the right time",
    ],
  },
] as const;

/** Longest team note, in characters (the database checks it too). */
export const NOTE_MAX = 5000;

export type CriterionKey = (typeof CRITERIA)[number]["key"];

export const RECOMMENDATIONS = [
  { value: "accept", label: "Accept" },
  { value: "interview", label: "Interview" },
  { value: "decline", label: "Decline" },
] as const;

export type Recommendation = (typeof RECOMMENDATIONS)[number]["value"];

export type ReviewDraft = {
  founder: number | null;
  business: number | null;
  fit: number | null;
  recommendation: Recommendation | null;
  notes: string;
};

export const emptyReview: ReviewDraft = {
  founder: null,
  business: null,
  fit: null,
  recommendation: null,
  notes: "",
};

/** How many of the five answers are still missing. */
export function missingAnswers(review: ReviewDraft): number {
  return (
    CRITERIA.filter((c) => review[c.key] === null).length +
    (review.recommendation ? 0 : 1) +
    (review.notes.trim() ? 0 : 1)
  );
}

export function isComplete(review: ReviewDraft): boolean {
  return missingAnswers(review) === 0;
}

/** One review's score: its three scores averaged. */
export function reviewScore(review: Pick<ReviewDraft, CriterionKey>): number | null {
  const scores = CRITERIA.map((c) => review[c.key]);
  if (scores.some((s) => s === null)) return null;
  return (scores as number[]).reduce((a, b) => a + b, 0) / scores.length;
}

/**
 * The application score: average the three scores in each review, then average
 * the reviews, to one decimal (the same rule as the database's list function).
 */
export function applicationScore(reviews: Pick<ReviewDraft, CriterionKey>[]): number | null {
  const scores = reviews.map(reviewScore).filter((s): s is number => s !== null);
  if (scores.length === 0) return null;
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(mean * 10) / 10;
}

export function recommendationLabel(value: string | null): string | null {
  return RECOMMENDATIONS.find((r) => r.value === value)?.label ?? null;
}
