import { afterEach, describe, expect, it, vi } from "vitest";

import { factText } from "@/content/facts";
import { resultsOpen, resultsOpenAt } from "@/lib/admin/deadline";
import {
  resultKey,
  sendResultRound,
  type ClaimedEmail,
  type ResultStore,
  type Sender,
} from "@/lib/admin/release";
import type { Email } from "@/lib/email/send";
import {
  applicationReminderEmail,
  reminderWording,
} from "@/lib/email/templates/application-reminder";
import { applicationResultEmail, type Outcome } from "@/lib/email/templates/application-result";
import { withoutYear } from "@/lib/format";

// The release action, with a lead signed in and a database that records whether it was reached.
const db = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: db.createClient }));
vi.mock("@/lib/auth/team", () => ({
  AdminAccessError: class AdminAccessError extends Error {},
  requireLead: async () => ({ id: "lead", isLead: true }),
}));

/*
 * Releasing results is safe to retry: a fake store that behaves like the database
 * functions (admin_claim_result_emails, admin_mark_result_email) and a fake email
 * provider that honours idempotency keys, as Resend does. No real email is sent.
 */

type Row = ClaimedEmail & { state: "pending" | "sending" | "sent" | "failed"; claimedAt: number };

class FakeStore implements ResultStore {
  now = 0;
  failMarkOnce = new Set<string>();
  constructor(public rows: Row[]) {}

  async claim(_batch: string, limit: number, retryFailed: boolean) {
    const taken = this.rows
      .filter(
        (r) =>
          r.state === "pending" ||
          (retryFailed && r.state === "failed") ||
          (r.state === "sending" && r.claimedAt < this.now - 10 * 60_000),
      )
      .slice(0, limit);
    for (const r of taken) Object.assign(r, { state: "sending", claimedAt: this.now });
    return taken.map((r): ClaimedEmail => ({
      id: r.id,
      applicationId: r.applicationId,
      outcome: r.outcome,
      toEmail: r.toEmail,
      name: r.name,
      business: r.business,
    }));
  }

  async mark(id: string, sent: boolean) {
    if (this.failMarkOnce.delete(id)) throw new Error("connection lost");
    const row = this.rows.find((r) => r.id === id)!;
    if (row.state === "sending") row.state = sent ? "sent" : "failed";
  }

  state(id: string) {
    return this.rows.find((r) => r.id === id)!.state;
  }
}

/** Delivers to an inbox; a repeated idempotency key is accepted but not delivered again. */
class FakeProvider {
  inbox: Email[] = [];
  keys = new Set<string>();
  failFor = new Set<string>();

  send: Sender = async (email) => {
    if (this.failFor.delete(email.to)) return { sent: false, error: "Rate limited" };
    if (email.idempotencyKey && this.keys.has(email.idempotencyKey))
      return { sent: true, id: "repeat" };
    if (email.idempotencyKey) this.keys.add(email.idempotencyKey);
    this.inbox.push(email);
    return { sent: true, id: `msg-${this.inbox.length}` };
  };

  received(to: string) {
    return this.inbox.filter((e) => e.to === to).length;
  }
}

const outcomes: Outcome[] = ["accepted", "waitlisted", "declined"];

function founders(n: number): Row[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `email-${i}`,
    applicationId: `app-${i}`,
    outcome: outcomes[i % 3]!,
    toEmail: `founder${i}@example.test`,
    name: `Founder ${i}`,
    business: `Business ${i}`,
    state: "pending" as const,
    claimedAt: 0,
  }));
}

const compose = (email: ClaimedEmail & { toEmail: string }) =>
  applicationResultEmail({
    to: email.toEmail,
    name: email.name,
    business: email.business,
    outcome: email.outcome,
    type: "local",
    statusUrl: "https://www.rastasikkim.org/apply/status",
  });

async function sendAll(store: FakeStore, provider: FakeProvider, retryFailed = false) {
  let sent = 0;
  let failed = 0;
  for (;;) {
    const round = await sendResultRound(store, "batch", provider.send, compose, {
      retryFailed: retryFailed && sent + failed === 0,
    });
    sent += round.sent;
    failed += round.failed;
    if (!round.more) return { sent, failed };
  }
}

describe("sending result emails", () => {
  it("emails every founder exactly once, in rounds", async () => {
    const store = new FakeStore(founders(45));
    const provider = new FakeProvider();
    expect(await sendAll(store, provider)).toEqual({ sent: 45, failed: 0 });
    for (let i = 0; i < 45; i++) expect(provider.received(`founder${i}@example.test`)).toBe(1);
    expect(store.rows.every((r) => r.state === "sent")).toBe(true);
  });

  it("sends nothing when run again", async () => {
    const store = new FakeStore(founders(6));
    const provider = new FakeProvider();
    await sendAll(store, provider);
    expect(await sendAll(store, provider)).toEqual({ sent: 0, failed: 0 });
    expect(await sendAll(store, provider, true)).toEqual({ sent: 0, failed: 0 });
    expect(provider.inbox).toHaveLength(6);
  });

  it("retrying after failures sends only the ones that failed", async () => {
    const store = new FakeStore(founders(6));
    const provider = new FakeProvider();
    provider.failFor.add("founder1@example.test").add("founder4@example.test");
    expect(await sendAll(store, provider)).toEqual({ sent: 4, failed: 2 });
    expect(store.state("email-1")).toBe("failed");

    // A plain retry leaves failed ones alone; "Send the rest" tries them again.
    expect(await sendAll(store, provider)).toEqual({ sent: 0, failed: 0 });
    expect(await sendAll(store, provider, true)).toEqual({ sent: 2, failed: 0 });
    for (let i = 0; i < 6; i++) expect(provider.received(`founder${i}@example.test`)).toBe(1);
  });

  it("if sending stops after an email went out, retrying never reaches that founder twice", async () => {
    const store = new FakeStore(founders(3));
    const provider = new FakeProvider();
    store.failMarkOnce.add("email-0");

    await expect(sendAll(store, provider)).rejects.toThrow("connection lost");
    expect(provider.received("founder0@example.test")).toBe(1);
    // Never marked failed, so an immediate retry does not resend it.
    expect(store.state("email-0")).toBe("sending");
    await sendAll(store, provider, true);
    expect(provider.received("founder0@example.test")).toBe(1);

    // Ten minutes later the claim is taken back and tried again with the same key:
    // the provider accepts it without delivering a second copy.
    store.now += 11 * 60_000;
    expect(await sendAll(store, provider)).toEqual({ sent: 1, failed: 0 });
    expect(store.state("email-0")).toBe("sent");
    for (let i = 0; i < 3; i++) expect(provider.received(`founder${i}@example.test`)).toBe(1);
  });

  it("two senders at once never send the same email", async () => {
    const store = new FakeStore(founders(30));
    const provider = new FakeProvider();
    const [a, b] = await Promise.all([sendAll(store, provider), sendAll(store, provider)]);
    expect(a.sent + b.sent).toBe(30);
    expect(provider.inbox).toHaveLength(30);
  });

  it("uses one key per application", async () => {
    const store = new FakeStore(founders(2));
    const provider = new FakeProvider();
    const seen: string[] = [];
    await sendResultRound(
      store,
      "batch",
      async (email) => {
        seen.push(email.idempotencyKey ?? "");
        return provider.send(email);
      },
      compose,
    );
    expect(seen).toEqual([resultKey("app-0"), resultKey("app-1")]);
  });
});

const base = {
  to: "founder@example.test",
  name: "Pema",
  business: "Hill Loom",
  type: "local" as const,
  statusUrl: "https://www.rastasikkim.org/apply/status",
};

describe("result emails", () => {
  it.each(outcomes)("%s: plain copy, a link to the status page, no placeholders", (outcome) => {
    const email = applicationResultEmail({ ...base, outcome });
    expect(email.subject).toMatch(/^Your RASTA application/);
    expect(email.text).toContain("Hello Pema,");
    expect(email.text).toContain("Thank you for applying with Hill Loom.");
    expect(email.text).toContain(base.statusUrl);
    expect(email.html).toContain(`href="${base.statusUrl}"`);
    for (const body of [email.text, email.html]) {
      expect(body).not.toMatch(/[—–]/);
      expect(body).not.toContain("[TBC");
    }
  });

  it("says what each outcome means", () => {
    expect(applicationResultEmail({ ...base, outcome: "accepted" }).text).toContain(
      "We are glad to offer you a place in the RASTA programme for founders in Sikkim, which runs 4 January to 15 March 2027.",
    );
    expect(applicationResultEmail({ ...base, outcome: "waitlisted" }).text).toContain(
      "you are on the waitlist",
    );
    expect(applicationResultEmail({ ...base, outcome: "declined" }).text).toContain(
      "We are not able to offer you a place",
    );
  });

  it("reads well with no name or business, and escapes what founders typed", () => {
    const plain = applicationResultEmail({
      ...base,
      name: null,
      business: null,
      outcome: "declined",
    });
    expect(plain.text).toContain("Hello,");
    expect(plain.text).toContain("Thank you for applying. We are not able");
    const typed = applicationResultEmail({ ...base, name: "<b>Pema</b>", outcome: "accepted" });
    expect(typed.html).not.toContain("<b>Pema</b>");
    expect(typed.html).toContain("&lt;b&gt;Pema&lt;/b&gt;");
  });
});

describe("replies reach the team", () => {
  const team = factText("contactEmail");

  it("result emails reply to the team's inbox", () => {
    for (const outcome of outcomes) {
      expect(applicationResultEmail({ ...base, outcome }).replyTo).toBe(team);
    }
  });

  it("reminders are on and reply to the team's inbox", () => {
    expect(reminderWording.approved).toBe(true);
    const email = applicationReminderEmail({
      to: "f@example.test",
      name: "Pema",
      applyUrl: "https://www.rastasikkim.org/apply",
      deadline: "28 December 2026",
    });
    expect(email.replyTo).toBe(team);
    expect(email.text).toContain("reply to this email and the team will help");
    expect(email.text).not.toMatch(/[—–]|\[TBC/);
  });
});

describe("release is locked until the results date", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    db.createClient.mockReset();
  });

  it("opens at the start of the results day, India time", () => {
    const openAt = resultsOpenAt("2 January 2027");
    expect(openAt?.toISOString()).toBe("2027-01-01T18:30:00.000Z");
    expect(resultsOpen(new Date("2027-01-01T23:59:59+05:30"), openAt)).toBe(false);
    expect(resultsOpen(new Date("2027-01-02T00:00:00+05:30"), openAt)).toBe(true);
  });

  it("stays locked while the date is not confirmed, and the confirmed date reads", () => {
    expect(resultsOpenAt("[TBC: results date]")).toBeNull();
    expect(resultsOpen(new Date("2030-01-01"), null)).toBe(false);
    expect(resultsOpenAt()).not.toBeNull();
  });

  it("tests may open it early, never in production", () => {
    const openAt = resultsOpenAt("2 January 2027");
    const before = new Date("2026-12-21T12:00:00+05:30");
    vi.stubEnv("ALLOW_EARLY_RESULTS", "true");
    expect(resultsOpen(before, openAt)).toBe(true);
    vi.stubEnv("VERCEL_ENV", "production");
    expect(resultsOpen(before, openAt)).toBe(false);
  });

  it("the server refuses a release before the date, without reaching the database", async () => {
    vi.stubEnv("ALLOW_EARLY_RESULTS", "");
    const openAt = resultsOpenAt()!;
    const { releaseResults } = await import("@/app/(admin)/admin/release-actions");

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(openAt.getTime() - 1);
    expect(await releaseResults("local")).toEqual({
      ok: false,
      message: `Results can go out from ${withoutYear(factText("resultsDate"))}. Nothing was sent.`,
    });
    expect(db.createClient).not.toHaveBeenCalled();

    // From the date on, the request reaches the database (which still checks decisions).
    db.createClient.mockResolvedValue({
      rpc: async () => ({
        data: null,
        error: { code: "P0001", message: "2 applications still need a decision." },
      }),
    });
    vi.setSystemTime(openAt);
    expect(await releaseResults("local")).toEqual({
      ok: false,
      message: "2 applications still need a decision. Nothing was sent.",
    });
    expect(db.createClient).toHaveBeenCalledOnce();
  });
});
