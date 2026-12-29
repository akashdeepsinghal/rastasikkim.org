import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Answers lock once sent (the blank "About you" bug). The database refuses too
 * (supabase/tests/database/sent_applications.test.sql); these tests prove the
 * server actions stop first, before anything reaches the database.
 */

type Result = { data: unknown; error: unknown };

/** A Supabase query builder stand-in: records each call, resolves to `result`. */
function query(result: Result, calls: unknown[][]) {
  const builder: object = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "then") return (resolve: (r: Result) => void) => resolve(result);
        if (prop === "maybeSingle" || prop === "single") return async () => result;
        return (...args: unknown[]) => {
          calls.push([prop, ...args]);
          return builder;
        };
      },
    },
  );
  return builder;
}

let fromResults: Result[] = [];
let fromCalls: unknown[][] = [];
const rpc = vi.fn();
const signInAnonymously = vi.fn();
let sessionUser: { id: string; email: null; isAnonymous: boolean } | null = null;

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => {
      fromCalls.push(["from", table]);
      return query(fromResults.shift() ?? { data: null, error: null }, fromCalls);
    },
    rpc,
    auth: { signInAnonymously },
  }),
}));
vi.mock("@/lib/auth/session", () => ({
  getUser: async () => sessionUser,
}));
vi.mock("@/lib/auth/origin", () => ({ requestOrigin: async () => "https://www.rastasikkim.org" }));
vi.mock("@/lib/email/send", () => ({ sendEmail: vi.fn(async () => ({ sent: true })) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const { isApplicationSent, saveStep, startApplication } =
  await import("@/app/(site)/apply/actions");

const appId = "0f4b8c1e-2d3a-4b5c-8d6e-7f8091a2b3c4";
const blankAboutYou = { fullName: "", email: "", phone: "", location: "", linkedin: "" };

function row(status: string) {
  return {
    id: appId,
    type: "local",
    status,
    answers: { you: { fullName: "Pema" } },
    consented_at: status === "draft" ? null : "2026-12-14T06:23:00Z",
    submitted_at: status === "draft" ? null : "2026-12-14T06:23:00Z",
    updated_at: "2026-12-14T06:23:00Z",
  };
}

beforeEach(() => {
  fromResults = [];
  fromCalls = [];
  rpc.mockReset();
  signInAnonymously.mockReset();
  sessionUser = { id: "user-1", email: null, isAnonymous: true };
});

describe("autosave on a sent application", () => {
  it("refuses, without writing anything", async () => {
    fromResults = [{ data: row("submitted"), error: null }];
    const result = await saveStep({ applicationId: appId, stepId: "you", values: blankAboutYou });
    expect(result).toEqual({ ok: false, reason: "locked" });
    expect(rpc).not.toHaveBeenCalled();
    expect(fromCalls.some(([method]) => method === "update")).toBe(false);
  });

  it("refuses once review has started too", async () => {
    fromResults = [{ data: row("in_review"), error: null }];
    const result = await saveStep({ applicationId: appId, stepId: "you", values: blankAboutYou });
    expect(result).toEqual({ ok: false, reason: "locked" });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("still saves a draft, and only updates it while it is a draft", async () => {
    fromResults = [
      { data: row("draft"), error: null },
      { data: null, error: null },
    ];
    rpc.mockResolvedValueOnce({ data: { you: { fullName: "Pema" } }, error: null });
    const result = await saveStep({
      applicationId: appId,
      stepId: "you",
      values: { fullName: "Pema" },
    });
    expect(result.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith("save_application_step", {
      p_application_id: appId,
      p_step: "you",
      p_values: { fullName: "Pema" },
    });
    expect(fromCalls).toContainEqual(["eq", "status", "draft"]);
  });

  it("reports locked when the database refuses (sent between the check and the save)", async () => {
    fromResults = [{ data: row("draft"), error: null }];
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const result = await saveStep({ applicationId: appId, stepId: "you", values: blankAboutYou });
    expect(result).toEqual({ ok: false, reason: "locked" });
  });
});

describe("a form that starts saving after the application was sent", () => {
  it("is not given the sent application", async () => {
    // The person's latest application of this type has been sent.
    fromResults = [{ data: row("submitted"), error: null }];
    await expect(startApplication("local")).resolves.toEqual({ ok: false, reason: "locked" });
    expect(fromCalls.some(([method]) => method === "insert")).toBe(false);
  });

  it("is given the person's draft", async () => {
    fromResults = [{ data: row("draft"), error: null }];
    await expect(startApplication("local")).resolves.toEqual({ ok: true, applicationId: appId });
  });
});

describe("once applications have closed", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-29T00:00:00+05:30"));
  });
  afterEach(() => vi.useRealTimers());

  it("starts nothing for a new visitor, not even a session", async () => {
    sessionUser = null;
    await expect(startApplication("local")).resolves.toEqual({ ok: false, reason: "closed" });
    expect(signInAnonymously).not.toHaveBeenCalled();
    expect(fromCalls).toEqual([]);
  });

  it("starts nothing for someone signed in who has no application", async () => {
    fromResults = [{ data: null, error: null }];
    await expect(startApplication("local")).resolves.toEqual({ ok: false, reason: "closed" });
    expect(fromCalls.some(([method]) => method === "insert")).toBe(false);
  });

  it("still opens and saves a draft started in time", async () => {
    fromResults = [{ data: row("draft"), error: null }];
    await expect(startApplication("local")).resolves.toEqual({ ok: true, applicationId: appId });

    fromResults = [
      { data: row("draft"), error: null },
      { data: null, error: null },
    ];
    rpc.mockResolvedValueOnce({ data: { you: { fullName: "Pema" } }, error: null });
    const saved = await saveStep({
      applicationId: appId,
      stepId: "you",
      values: { fullName: "Pema" },
    });
    expect(saved.ok).toBe(true);
  });

  it("still starts one until the last moment of the deadline day in India", async () => {
    vi.setSystemTime(new Date("2026-12-28T23:59:59+05:30"));
    fromResults = [
      { data: null, error: null },
      { data: row("draft"), error: null },
    ];
    await expect(startApplication("local")).resolves.toEqual({ ok: true, applicationId: appId });
    expect(fromCalls).toContainEqual(["insert", { type: "local" }]);
  });
});

describe("asking whether the application was sent (so an old copy of the form can say so)", () => {
  it("is true once sent, false for a draft or nothing yet", async () => {
    fromResults = [{ data: { status: "submitted" }, error: null }];
    await expect(isApplicationSent("local")).resolves.toBe(true);
    fromResults = [{ data: { status: "draft" }, error: null }];
    await expect(isApplicationSent("local")).resolves.toBe(false);
    fromResults = [{ data: null, error: null }];
    await expect(isApplicationSent("local")).resolves.toBe(false);
  });

  it("reads only the caller's own application", async () => {
    fromResults = [{ data: { status: "submitted" }, error: null }];
    await isApplicationSent("local");
    expect(fromCalls).toContainEqual(["eq", "applicant_id", "user-1"]);
  });

  it("refuses an unknown form type", async () => {
    await expect(isApplicationSent("admin")).resolves.toBe(false);
    expect(fromCalls).toEqual([]);
  });
});
