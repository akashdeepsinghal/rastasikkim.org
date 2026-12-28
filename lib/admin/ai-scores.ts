import "server-only";

import {
  AI_CRITERIA,
  aiScore,
  type AiConfidence,
  type AiRatings,
  type AiResult,
} from "@/lib/admin/ai-score";
import type { AiSource } from "@/lib/admin/list";
import type { TeamMember } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import type { Answers } from "@/lib/forms/engine";
import { createClient } from "@/lib/supabase/server";

function ratingsOf(row: AiRatings): AiRatings {
  return Object.fromEntries(AI_CRITERIA.map((c) => [c.key, row[c.key]])) as AiRatings;
}

/**
 * Every AI Score, by application, for leads. Row-level security decides who reads them.
 * "failed" keeps the applications themselves readable when only this part breaks.
 */
export async function loadAiSources(
  member: TeamMember,
): Promise<ReadonlyMap<string, AiSource> | "failed" | null> {
  if (!member.isLead) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("application_ai_scores")
    .select("application_id, proof, founder, offer, fit, growth, confidence");
  if (error) {
    console.error("Could not load AI Scores:", error.code, error.message);
    return "failed";
  }
  return new Map(
    data.map((row) => [
      row.application_id,
      { ratings: ratingsOf(row), confidence: row.confidence as AiConfidence },
    ]),
  );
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
  const { data: row, error } = await supabase
    .from("application_ai_scores")
    .select("*")
    .eq("application_id", app.id)
    .maybeSingle();
  if (error) {
    console.error("Could not load an AI Score:", error.code, error.message);
    return { state: "failed" };
  }
  if (!row) return { state: "none" };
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
