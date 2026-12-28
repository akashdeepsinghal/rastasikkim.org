import "server-only";

import {
  AI_CRITERIA,
  aiScore,
  type AiConfidence,
  type AiRatings,
  type AiResult,
} from "@/lib/admin/ai-score";
import type { AiHidden, AiSource } from "@/lib/admin/list";
import type { TeamMember } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import type { Answers } from "@/lib/forms/engine";
import { createClient } from "@/lib/supabase/server";

function ratingsOf(row: AiRatings): AiRatings {
  return Object.fromEntries(AI_CRITERIA.map((c) => [c.key, row[c.key]])) as AiRatings;
}

/**
 * The AI Scores this lead may see, by application, and the ones held back until
 * their own review. The database decides: a row it does not return is never shown.
 * "failed" keeps the applications themselves readable when only this part breaks.
 */
export async function loadAiSources(
  member: TeamMember,
): Promise<ReadonlyMap<string, AiSource> | "failed" | null> {
  if (!member.isLead) return null;
  const supabase = await createClient();
  const [scores, mine, reviewed] = await Promise.all([
    supabase
      .from("application_ai_scores")
      .select("application_id, proof, founder, offer, fit, growth, confidence"),
    supabase
      .from("review_assignments")
      .select("application_id, stepped_aside_at")
      .eq("reviewer_id", member.id),
    supabase
      .from("application_reviews")
      .select("application_id")
      .eq("reviewer_id", member.id)
      .not("submitted_at", "is", null),
  ]);
  const error = scores.error ?? mine.error ?? reviewed.error;
  if (error) {
    console.error("Could not load AI Scores:", error.code, error.message);
    return "failed";
  }

  const sources = new Map<string, AiSource>();
  const done = new Set(reviewed.data!.map((r) => r.application_id));
  for (const a of mine.data!) {
    if (done.has(a.application_id)) continue;
    sources.set(a.application_id, { hidden: a.stepped_aside_at ? "stepped-aside" : "review" });
  }
  for (const row of scores.data!) {
    sources.set(row.application_id, {
      ratings: ratingsOf(row),
      confidence: row.confidence as AiConfidence,
    });
  }
  return sources;
}

/** The AI Score on an application's page. */
export type AiDetail =
  | (AiResult & {
      state: "scored";
      confidence: AiConfidence;
      why: string;
      ask: string | null;
      verify: string | null;
      /** India time */
      ratedAt: string;
      /** The answers changed after the AI read them. */
      outdated: boolean;
    })
  | { state: "hidden"; reason: AiHidden }
  /** Not scored yet. */
  | { state: "none" }
  /** It could not be read. */
  | { state: "failed" };

/** One sent local application's AI Score, with its reasons. Null for reviewers. */
export async function loadAiDetail(
  member: TeamMember,
  app: { id: string; answers: Answers; answersUpdatedAt: string },
): Promise<AiDetail | null> {
  if (!member.isLead) return null;
  const supabase = await createClient();
  const [score, mine] = await Promise.all([
    supabase.from("application_ai_scores").select("*").eq("application_id", app.id).maybeSingle(),
    supabase
      .from("review_assignments")
      .select("stepped_aside_at")
      .eq("application_id", app.id)
      .eq("reviewer_id", member.id)
      .maybeSingle(),
  ]);
  const error = score.error ?? mine.error;
  if (error) {
    console.error("Could not load an AI Score:", error.code, error.message);
    return { state: "failed" };
  }
  const row = score.data;
  if (row) {
    return {
      state: "scored",
      ...aiScore(app.answers, ratingsOf(row)),
      confidence: row.confidence as AiConfidence,
      why: row.why,
      ask: row.ask,
      verify: row.verify,
      ratedAt: formatIndiaDateTime(row.rated_at),
      outdated: Date.parse(app.answersUpdatedAt) > Date.parse(row.answers_version),
    };
  }
  if (!mine.data) return { state: "none" };
  if (mine.data.stepped_aside_at) return { state: "hidden", reason: "stepped-aside" };
  const own = await supabase
    .from("application_reviews")
    .select("submitted_at")
    .eq("application_id", app.id)
    .eq("reviewer_id", member.id)
    .maybeSingle();
  return own.data?.submitted_at ? { state: "none" } : { state: "hidden", reason: "review" };
}
