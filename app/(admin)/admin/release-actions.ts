"use server";

import { z } from "zod";

import { factText } from "@/content/facts";
import { resultsOpen, resultsOpenAt } from "@/lib/admin/deadline";
import { sendResultRound, type ClaimedEmail, type ResultStore } from "@/lib/admin/release";
import { AdminAccessError, requireLead } from "@/lib/auth/team";
import { sendEmail } from "@/lib/email/send";
import { applicationResultEmail } from "@/lib/email/templates/application-result";
import { withoutYear } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo/site";
import { createClient } from "@/lib/supabase/server";

/*
 * Releasing results (docs/admin-handoff.md, "Decisions and results"). Leads only:
 * checked here, and again in the database functions. Safe to retry: the database
 * queues one email per application and hands each out once, and every email
 * carries an idempotency key, so a repeat never reaches a founder twice.
 */

type Failure = { ok: false; message: string };
export type ReleaseResult = { ok: true; sent: number; failed: number; left: number } | Failure;

const programmeSchema = z.enum(["local", "residency"]);
type Programme = z.infer<typeof programmeSchema>;
type Client = Awaited<ReturnType<typeof createClient>>;

/** Sending stops after this long and reports what is left, so a request never times out. */
const BUDGET_MS = 40_000;

async function asLead(): Promise<Failure | null> {
  try {
    await requireLead();
    return null;
  } catch (error) {
    if (error instanceof AdminAccessError)
      return { ok: false, message: "Only RASTA leads can release results." };
    throw error;
  }
}

function storeFor(supabase: Client): ResultStore {
  return {
    async claim(batchId, limit, retryFailed) {
      const { data, error } = await supabase.rpc("admin_claim_result_emails", {
        p_batch: batchId,
        p_limit: limit,
        p_retry_failed: retryFailed,
      });
      if (error) throw error;
      return (data ?? []).map((r): ClaimedEmail => ({
        id: r.id,
        applicationId: r.application_id,
        outcome: r.outcome as ClaimedEmail["outcome"],
        toEmail: r.to_email,
        name: r.name,
        business: r.business,
      }));
    },
    async mark(id, sent, providerId, error) {
      const { error: markError } = await supabase.rpc("admin_mark_result_email", {
        p_id: id,
        p_sent: sent,
        p_provider_id: providerId ?? undefined,
        p_error: error ?? undefined,
      });
      if (markError) throw markError;
    },
  };
}

async function sendBatch(
  supabase: Client,
  batchId: string,
  programme: Programme,
  retryFailed: boolean,
): Promise<ReleaseResult> {
  const store = storeFor(supabase);
  const statusUrl = absoluteUrl("/apply/status");
  const started = Date.now();
  let sent = 0;
  let failed = 0;
  try {
    for (;;) {
      const round = await sendResultRound(
        store,
        batchId,
        sendEmail,
        (email) =>
          applicationResultEmail({
            to: email.toEmail,
            name: email.name,
            business: email.business,
            outcome: email.outcome,
            type: programme,
            statusUrl,
          }),
        // Failed ones are retried once per click, not in a loop.
        { retryFailed: retryFailed && sent + failed === 0 },
      );
      sent += round.sent;
      failed += round.failed;
      if (!round.more || Date.now() - started > BUDGET_MS) break;
    }
  } catch (error) {
    console.error("[results] Sending stopped", error instanceof Error ? error.message : error);
  }

  const { count } = await supabase
    .from("result_emails")
    .select("id", { count: "exact", head: true })
    .eq("batch_id", batchId)
    .in("state", ["pending", "sending", "failed"]);
  return { ok: true, sent, failed, left: count ?? 0 };
}

/**
 * Locks every decision, updates what founders see and emails each founder once.
 * Refused before the results date (content/facts.ts, resultsDate) and while
 * anything is In review or Interview.
 */
export async function releaseResults(programme: unknown): Promise<ReleaseResult> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = programmeSchema.safeParse(programme);
  if (!parsed.success) return { ok: false, message: "Choose a programme." };
  if (!resultsOpen()) {
    return {
      ok: false,
      message: resultsOpenAt()
        ? `Results can go out from ${withoutYear(factText("resultsDate"))}. Nothing was sent.`
        : "The results date is not confirmed yet. Nothing was sent.",
    };
  }

  const supabase = await createClient();
  const { data: batch, error } = await supabase.rpc("admin_release_results", {
    p_type: parsed.data,
  });
  if (error) {
    return {
      ok: false,
      message:
        error.code === "P0001"
          ? `${error.message} Nothing was sent.`
          : "We could not release the results. Nothing was sent. Try again.",
    };
  }
  if (!batch) return { ok: false, message: "There are no applications to release." };
  return sendBatch(supabase, batch, parsed.data, false);
}

/** After a release: sends what is still waiting, and tries failed emails once more. */
export async function sendRemainingResults(programme: unknown): Promise<ReleaseResult> {
  const denied = await asLead();
  if (denied) return denied;
  const parsed = programmeSchema.safeParse(programme);
  if (!parsed.success) return { ok: false, message: "Choose a programme." };

  const supabase = await createClient();
  const { data: batch, error } = await supabase
    .from("result_batches")
    .select("id")
    .eq("programme", parsed.data)
    .order("released_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return { ok: false, message: "We could not send the emails. Try again." };
  if (!batch) return { ok: false, message: "Results have not been released yet." };
  return sendBatch(supabase, batch.id, parsed.data, true);
}
