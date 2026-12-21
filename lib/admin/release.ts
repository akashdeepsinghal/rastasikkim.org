/*
 * Sending result emails, safe to retry (docs/admin-handoff.md, "Decisions and
 * results"). The database queues one email per application; this sends them.
 *
 * Each email is claimed before it is sent and marked after, so a retry sends only
 * what has not gone out. If the process dies between sending and marking, the
 * claim expires and the email is tried again with the same idempotency key, which
 * the provider uses to drop the repeat. Pure: the store and the sender are passed
 * in, so tests use fakes and send no real email.
 */
import type { Email } from "@/lib/email/send";

export type ClaimedEmail = {
  id: string;
  applicationId: string;
  outcome: "accepted" | "waitlisted" | "declined";
  toEmail: string | null;
  name: string | null;
  business: string | null;
};

export interface ResultStore {
  /**
   * Takes up to `limit` emails that still need sending, marking them as being sent.
   * Failed ones only when `retryFailed`.
   */
  claim(batchId: string, limit: number, retryFailed: boolean): Promise<ClaimedEmail[]>;
  mark(id: string, sent: boolean, providerId?: string | null, error?: string | null): Promise<void>;
}

export type Sender = (
  email: Email,
) => Promise<{ sent: boolean; id?: string | null; error?: string }>;

/** One key per application: the same founder is never emailed twice for a result. */
export function resultKey(applicationId: string): string {
  return `rasta-result-${applicationId}`;
}

/**
 * Sends one round of queued result emails (a few at a time) and reports what
 * happened. Call again while `more` is true.
 */
export async function sendResultRound(
  store: ResultStore,
  batchId: string,
  send: Sender,
  compose: (email: ClaimedEmail & { toEmail: string }) => Email,
  {
    limit = 20,
    concurrency = 5,
    retryFailed = false,
  }: { limit?: number; concurrency?: number; retryFailed?: boolean } = {},
): Promise<{ sent: number; failed: number; more: boolean }> {
  const claimed = await store.claim(batchId, limit, retryFailed);
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < claimed.length; i += concurrency) {
    const settled = await Promise.allSettled(
      claimed.slice(i, i + concurrency).map(async (email) => {
        if (!email.toEmail) {
          await store.mark(email.id, false, null, "No email address");
          failed += 1;
          return;
        }
        let result: Awaited<ReturnType<Sender>>;
        try {
          result = await send({
            ...compose({ ...email, toEmail: email.toEmail }),
            idempotencyKey: resultKey(email.applicationId),
          });
        } catch (error) {
          result = { sent: false, error: error instanceof Error ? error.message : undefined };
        }
        // If this fails after a send, the email stays claimed: it is never marked
        // failed (which would invite a resend now), and if it is taken back later
        // the same key stops the provider sending it twice.
        await store.mark(email.id, result.sent, result.id ?? null, result.sent ? null : "Not sent");
        if (result.sent) sent += 1;
        else failed += 1;
      }),
    );
    const stopped = settled.find((r) => r.status === "rejected");
    if (stopped) throw stopped.reason;
  }
  return { sent, failed, more: claimed.length === limit };
}
