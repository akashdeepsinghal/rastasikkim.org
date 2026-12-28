#!/usr/bin/env node
/**
 * Loads AI ratings into application_ai_scores, for the AI Score leads see in /admin.
 * Runs with the Supabase secret key, on your machine, never in the browser.
 *
 * Usage:
 *   pnpm ai-scores <file.json>          says what would change, and writes nothing
 *   pnpm ai-scores <file.json> --yes    writes it
 *
 * The file holds the reasons behind each rating, so keep it OUT of this repository:
 *   { "ratedAt": "2026-12-28T09:00:00Z",
 *     "scores": [{ "applicationId": "...",
 *                  "answersVersion": "<answers_updated_at of the answers that were rated>",
 *                  "ratings": { "proof": 0, "founder": 0, "offer": 0, "fit": 0, "growth": 0 },
 *                  "confidence": "high" | "medium" | "low",
 *                  "why": "...", "ask": "..." | null, "verify": "..." | null }] }
 *
 * It acts on NEXT_PUBLIC_SUPABASE_URL with SUPABASE_SECRET_KEY, as `pnpm team` does.
 * Safe to run again: an application's newer ratings replace its older ones. Drafts and
 * applications that are not in the database are skipped. It never prints a name or reason.
 */
import { readFileSync } from "node:fs";
import { relative, isAbsolute, resolve } from "node:path";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const write = args.includes("--yes");
const files = args.filter((a) => a !== "--yes");
if (files.length !== 1 || files[0].startsWith("--")) {
  fail("Usage: pnpm ai-scores <file.json> [--yes]");
}

const file = resolve(files[0]);
const fromRepo = relative(process.cwd(), file);
if (!fromRepo.startsWith("..") && !isAbsolute(fromRepo)) {
  fail("Keep the ratings file outside this repository: it describes real applicants.");
}

const rating = z.int().min(0).max(4);
const text = z.string().trim().min(1).max(1000);
const time = z.iso.datetime({ offset: true });
const schema = z.object({
  ratedAt: time,
  scores: z
    .array(
      z.object({
        applicationId: z.uuid(),
        answersVersion: time,
        ratings: z.strictObject({
          proof: rating,
          founder: rating,
          offer: rating,
          fit: rating,
          growth: rating,
        }),
        confidence: z.enum(["high", "medium", "low"]),
        why: text,
        ask: text.nullable(),
        verify: text.nullable(),
      }),
    )
    .min(1),
});

let json;
try {
  json = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  fail(`Could not read the file: ${error.message}`);
}
const parsed = schema.safeParse(json);
if (!parsed.success) fail(`The file is not in the right shape.\n${z.prettifyError(parsed.error)}`);
const { ratedAt, scores } = parsed.data;
if (new Set(scores.map((s) => s.applicationId)).size !== scores.length) {
  fail("The file rates an application twice.");
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key)
  fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (pnpm db:env for the local stack).");
const isLocal = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(url);
console.log(`Project: ${new URL(url).host}${isLocal ? " (local)" : ""}`);

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const [sent, existing] = await Promise.all([
  supabase.from("applications").select("id").eq("type", "local").neq("status", "draft"),
  supabase.from("application_ai_scores").select("application_id, rated_at"),
]);
if (sent.error) fail(`Could not read applications: ${sent.error.message}`);
if (existing.error) fail(`Could not read AI Scores: ${existing.error.message}`);

const sentIds = new Set(sent.data.map((a) => a.id));
const ratedBefore = new Map(existing.data.map((s) => [s.application_id, Date.parse(s.rated_at)]));
const known = scores.filter((s) => sentIds.has(s.applicationId));
const newer = known.filter((s) => {
  const before = ratedBefore.get(s.applicationId);
  return before === undefined || before < Date.parse(ratedAt);
});
const added = newer.filter((s) => !ratedBefore.has(s.applicationId)).length;
const inFile = new Set(known.map((s) => s.applicationId));
const unscored = [...sentIds].filter((id) => !inFile.has(id) && !ratedBefore.has(id)).length;

console.log(`${added} to add, ${newer.length - added} to update.`);
if (known.length > newer.length) console.log(`${known.length - newer.length} already up to date.`);
if (scores.length > known.length)
  console.log(`${scores.length - known.length} skipped: a draft, or not in this database.`);
if (unscored > 0) console.log(`${unscored} sent local applications will still have no AI Score.`);

if (!write) {
  console.log("Nothing written. Run again with --yes to write it.");
} else if (newer.length > 0) {
  // One statement, so either every score is written or none is.
  const { error } = await supabase.from("application_ai_scores").upsert(
    newer.map((s) => ({
      application_id: s.applicationId,
      ...s.ratings,
      confidence: s.confidence,
      why: s.why,
      ask: s.ask,
      verify: s.verify,
      answers_version: s.answersVersion,
      rated_at: ratedAt,
    })),
  );
  if (error) fail(`Could not write the scores: ${error.message}`);
  console.log(`Wrote ${newer.length}.`);
}
