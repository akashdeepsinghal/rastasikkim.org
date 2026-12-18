import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  adminReturnPath,
  codeDigits,
  countdown,
  isCompleteCode,
  isExpectedSendError,
  verifyFailure,
} from "@/lib/auth/admin-sign-in";
import { initials, isLead, teamRoleLabel, teamRoles } from "@/lib/auth/roles";
import { formatIndiaDateTime, withoutYear } from "@/lib/format";

// ---------------------------------------------------------------------------
// Mocks for the server pieces: the signed-in user and the Supabase client.
// ---------------------------------------------------------------------------

const auth = {
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
};
let profileRow: { full_name: string | null; email: string | null; roles: string[] } | null = null;

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth,
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: profileRow, error: null }) }),
      }),
    }),
  }),
}));

let sessionUser: { id: string; email: string | null; isAnonymous: boolean } | null = null;
vi.mock("@/lib/auth/session", () => ({ getUser: async () => sessionUser }));
vi.mock("@/lib/auth/origin", () => ({ requestOrigin: async () => "https://www.rastasikkim.org" }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const { requestAdminCode, verifyAdminCode } = await import("@/app/(admin)/admin/actions");
const { getAdminAccess, requireLead, requireTeamMember, AdminAccessError } =
  await import("@/lib/auth/team");

beforeEach(() => {
  vi.clearAllMocks();
  profileRow = null;
  sessionUser = null;
});

// ---------------------------------------------------------------------------

describe("team roles", () => {
  it("keeps only team roles, in a fixed order, and ignores the rest", () => {
    expect(teamRoles(["reviewer", "mentor", "lead"])).toEqual(["lead", "reviewer"]);
    expect(teamRoles(["mentor"])).toEqual([]);
    expect(teamRoles([])).toEqual([]);
    expect(teamRoles(null)).toEqual([]);
  });

  it("adds permissions up: a person with several roles is a lead if any role is lead", () => {
    expect(isLead(teamRoles(["reviewer", "lead"]))).toBe(true);
    expect(isLead(teamRoles(["reviewer"]))).toBe(false);
    expect(teamRoleLabel(teamRoles(["reviewer", "lead"]))).toBe("Lead");
    expect(teamRoleLabel(teamRoles(["reviewer"]))).toBe("Reviewer");
  });

  it("makes initials from a name, or the email", () => {
    expect(initials("Akash Singhal", "a@example.com")).toBe("AS");
    expect(initials("Pema Lhaden Bhutia", null)).toBe("PB");
    expect(initials("Maya", null)).toBe("M");
    expect(initials(null, "lead@rasta.test")).toBe("L");
    expect(initials("  ", null)).toBe("?");
  });
});

describe("who may see admin pages", () => {
  it("signed out: the sign-in screen", async () => {
    await expect(getAdminAccess()).resolves.toEqual({ status: "signed-out" });
  });

  it("a signed-in applicant (no roles): blocked", async () => {
    sessionUser = { id: "u1", email: "founder@example.com", isAnonymous: false };
    profileRow = { full_name: "A Founder", email: "founder@example.com", roles: [] };
    await expect(getAdminAccess()).resolves.toEqual({
      status: "blocked",
      email: "founder@example.com",
      isAnonymous: false,
    });
  });

  it("an anonymous applicant: blocked, with no email", async () => {
    sessionUser = { id: "u2", email: null, isAnonymous: true };
    profileRow = { full_name: null, email: null, roles: [] };
    await expect(getAdminAccess()).resolves.toMatchObject({
      status: "blocked",
      email: null,
      isAnonymous: true,
    });
  });

  it("someone with only a non-team role (a future mentor): blocked", async () => {
    sessionUser = { id: "u3", email: "mentor@example.com", isAnonymous: false };
    profileRow = { full_name: null, email: "mentor@example.com", roles: ["mentor"] };
    await expect(getAdminAccess()).resolves.toMatchObject({ status: "blocked" });
  });

  it("a reviewer: on the team, not a lead", async () => {
    sessionUser = { id: "u4", email: "r@example.com", isAnonymous: false };
    profileRow = { full_name: "Maya Rai", email: "r@example.com", roles: ["reviewer"] };
    await expect(getAdminAccess()).resolves.toEqual({
      status: "team",
      member: {
        id: "u4",
        email: "r@example.com",
        name: "Maya Rai",
        roles: ["reviewer"],
        isLead: false,
      },
    });
    await expect(requireTeamMember()).resolves.toMatchObject({ id: "u4" });
    await expect(requireLead()).rejects.toBeInstanceOf(AdminAccessError);
  });

  it("server actions refuse anyone not on the team", async () => {
    await expect(requireTeamMember()).rejects.toBeInstanceOf(AdminAccessError);
    sessionUser = { id: "u1", email: "founder@example.com", isAnonymous: false };
    profileRow = { full_name: null, email: "founder@example.com", roles: [] };
    await expect(requireTeamMember()).rejects.toBeInstanceOf(AdminAccessError);
    await expect(requireLead()).rejects.toBeInstanceOf(AdminAccessError);
  });

  it("a lead passes both checks", async () => {
    sessionUser = { id: "u5", email: "l@example.com", isAnonymous: false };
    profileRow = { full_name: null, email: "l@example.com", roles: ["lead"] };
    await expect(requireLead()).resolves.toMatchObject({ isLead: true });
  });
});

describe("asking for a sign-in code", () => {
  it("answers the same whether or not the email has an account", async () => {
    auth.signInWithOtp.mockResolvedValueOnce({ data: {}, error: null });
    const onTeam = await requestAdminCode("Lead@Rasta.test");
    auth.signInWithOtp.mockResolvedValueOnce({
      data: {},
      error: { status: 422, code: "otp_disabled", message: "Signups not allowed for otp" },
    });
    const notOnTeam = await requestAdminCode("stranger@example.com");

    expect(onTeam).toEqual({ ok: true, email: "lead@rasta.test" });
    expect(notOnTeam).toEqual({ ok: true, email: "stranger@example.com" });
  });

  it("never creates an account, and sends the email's button back to the admin page", async () => {
    auth.signInWithOtp.mockResolvedValueOnce({ data: {}, error: null });
    await requestAdminCode("lead@rasta.test", "/admin/applications/abc");
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "lead@rasta.test",
      options: {
        shouldCreateUser: false,
        emailRedirectTo:
          "https://www.rastasikkim.org/auth/confirm?next=%2Fadmin%2Fapplications%2Fabc",
      },
    });
  });

  it("refuses an address that is not an email, without calling Supabase", async () => {
    await expect(requestAdminCode("not-an-email")).resolves.toEqual({
      ok: false,
      reason: "invalid-email",
    });
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("only logs unexpected failures, and never the address", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    auth.signInWithOtp.mockResolvedValueOnce({
      data: {},
      error: { status: 500, code: "unexpected_failure" },
    });
    await requestAdminCode("lead@rasta.test");
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).not.toContain("lead@rasta.test");
    log.mockRestore();
  });
});

describe("checking a code", () => {
  it("passes a complete code to Supabase as an email OTP", async () => {
    auth.verifyOtp.mockResolvedValueOnce({ data: {}, error: null });
    await expect(verifyAdminCode({ email: "lead@rasta.test", code: "393337" })).resolves.toEqual({
      ok: true,
    });
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      email: "lead@rasta.test",
      token: "393337",
      type: "email",
    });
  });

  it("refuses incomplete codes without calling Supabase", async () => {
    await expect(verifyAdminCode({ email: "lead@rasta.test", code: "123" })).resolves.toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(auth.verifyOtp).not.toHaveBeenCalled();
  });

  it("reports a wrong or expired code the same way", async () => {
    auth.verifyOtp.mockResolvedValueOnce({
      data: {},
      error: { status: 403, code: "otp_expired", message: "Token has expired or is invalid" },
    });
    await expect(verifyAdminCode({ email: "lead@rasta.test", code: "000000" })).resolves.toEqual({
      ok: false,
      reason: "wrong-or-expired",
    });
  });
});

describe("sign-in helpers", () => {
  it("keeps the digits of a typed or pasted code", () => {
    expect(codeDigits("482 913")).toBe("482913");
    expect(codeDigits("Your code: 48-29-13")).toBe("482913");
    expect(codeDigits("12345678")).toBe("123456");
    expect(isCompleteCode("482913")).toBe(true);
    expect(isCompleteCode("48291")).toBe(false);
  });

  it("treats no account, too soon and too many as expected", () => {
    expect(isExpectedSendError(null)).toBe(true);
    expect(isExpectedSendError({ status: 422, code: "otp_disabled" })).toBe(true);
    expect(isExpectedSendError({ status: 429, code: "over_email_send_rate_limit" })).toBe(true);
    expect(isExpectedSendError({ status: 500, code: "unexpected_failure" })).toBe(false);
  });

  it("maps verify errors", () => {
    expect(verifyFailure({ status: 403, code: "otp_expired" })).toBe("wrong-or-expired");
    expect(verifyFailure({ status: 429, code: "over_request_rate_limit" })).toBe("too-many");
    expect(verifyFailure({ status: 503 })).toBe("error");
  });

  it("returns only to admin pages", () => {
    expect(adminReturnPath("/admin/applications/abc")).toBe("/admin/applications/abc");
    expect(adminReturnPath("/admin")).toBe("/admin");
    expect(adminReturnPath("/apply")).toBe("/admin");
    expect(adminReturnPath("/administrator")).toBe("/admin");
    expect(adminReturnPath("https://evil.example/admin")).toBe("/admin");
    expect(adminReturnPath("//evil.example/admin")).toBe("/admin");
    expect(adminReturnPath(undefined)).toBe("/admin");
  });

  it("counts down in minutes and seconds", () => {
    expect(countdown(60)).toBe("1:00");
    expect(countdown(9)).toBe("0:09");
    expect(countdown(0)).toBe("0:00");
  });
});

describe("dates on admin pages", () => {
  it("shows stored UTC times in India time", () => {
    expect(formatIndiaDateTime("2026-12-14T06:23:00Z")).toBe("14 Dec 2026, 11:53 am");
  });

  it("drops the year from a fact date", () => {
    expect(withoutYear("28 December 2026")).toBe("28 December");
    expect(withoutYear("[TBC: date]")).toBe("[TBC: date]");
  });
});
