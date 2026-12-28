/*
 * The AI Score, 0 to 100: which applicants to call first. Leads only (row-level
 * security on application_ai_scores). It orders calls; people make every decision.
 *
 * An AI rates five things from 0 to 4, stored in the database. The rest of the
 * points come from the form, so the score follows a corrected answer. Pure and tested.
 */
import type { Answers } from "@/lib/forms/engine";

export const AI_CRITERIA = [
  { key: "proof", name: "Proof of sales", points: 15 },
  { key: "founder", name: "Founder drive", points: 20 },
  { key: "offer", name: "Clear offer and buyer", points: 15 },
  { key: "fit", name: "Programme fit", points: 20 },
  { key: "growth", name: "Growth and local value", points: 10 },
] as const;

export type AiCriterion = (typeof AI_CRITERIA)[number]["key"];
export type AiRatings = Record<AiCriterion, number>;
export type AiConfidence = "high" | "medium" | "low";

/** Points for "Where is the business today?" on the local form. */
const STAGE_POINTS: Record<string, number> = { idea: 0, early: 6, selling: 12, growing: 15 };
const STAGE_MAX = 15;
const COMMITMENT_MAX = 5;

export type AiRoute = "call" | "short" | "message" | "idea";

/** In the order leads should work through them. */
export const AI_ROUTES: readonly { key: AiRoute; label: string; next: string }[] = [
  { key: "call", label: "Call first", next: "Have a 30-minute call." },
  { key: "short", label: "Short call", next: "Have a 10-minute call to confirm sales." },
  {
    key: "message",
    label: "Message first",
    next: "Send a few questions on WhatsApp, then decide.",
  },
  {
    key: "idea",
    label: "Idea stage",
    next: "Not selling yet. Compare with other idea-stage founders.",
  },
];

export const routeOf = (key: AiRoute) => AI_ROUTES.find((r) => r.key === key)!;

export type AiPart = { name: string; points: number; of: number; rating: number | null };
export type AiResult = { score: number; route: AiRoute; parts: AiPart[] };

export function aiScore(answers: Answers, ratings: AiRatings): AiResult {
  // Someone who has not started is at the idea stage, whatever stage they ticked.
  const stage =
    answers.business?.started === "not-yet" ? "idea" : String(answers.business?.stage ?? "");
  const yes = [answers.commitment?.hours, answers.commitment?.sessions].filter(
    (v) => v === "yes",
  ).length;

  const parts: AiPart[] = [
    { name: "Stage of business", points: STAGE_POINTS[stage] ?? 0, of: STAGE_MAX, rating: null },
    ...AI_CRITERIA.map((c) => ({
      name: c.name,
      points: (c.points * ratings[c.key]) / 4,
      of: c.points,
      rating: ratings[c.key],
    })),
    {
      name: "Time commitment",
      points: (COMMITMENT_MAX * yes) / 2,
      of: COMMITMENT_MAX,
      rating: null,
    },
  ];
  // One decimal, halves up (the small addition absorbs binary rounding, as in 63.75).
  const score = Math.floor(parts.reduce((sum, p) => sum + p.points, 0) * 10 + 0.5 + 1e-9) / 10;

  const route: AiRoute =
    score >= 60
      ? "call"
      : stage === "idea"
        ? "idea"
        : // Anyone who says they sell regularly gets a call, however thin the form.
          score >= 45 || stage === "selling" || stage === "growing"
          ? "short"
          : "message";
  return { score, route, parts };
}
