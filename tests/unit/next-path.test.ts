import { describe, expect, it } from "vitest";

import { safeNextPath, signInPath } from "@/lib/auth/next-path";

describe("safeNextPath", () => {
  it.each([
    ["/apply/residency", "/apply/residency"],
    ["/apply/status?type=local#top", "/apply/status?type=local#top"],
    ["/faq", "/faq"],
  ])("keeps the same-site path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    ["https://evil.example/phish"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["javascript:alert(1)"],
    ["apply"],
    [""],
    [undefined],
    [null],
    [42],
    ["/" + "a".repeat(600)],
  ])("falls back for %s", (input) => {
    expect(safeNextPath(input)).toBe("/apply/local");
  });

  it("never sends someone back to the auth routes", () => {
    expect(safeNextPath("/auth/confirm?token_hash=x")).toBe("/apply/local");
    expect(safeNextPath("/sign-in")).toBe("/apply/local");
  });

  it("uses the given fallback", () => {
    expect(safeNextPath("https://evil.example", "/admin")).toBe("/admin");
  });

  it("builds a sign-in path with an encoded next", () => {
    expect(signInPath("/apply/residency")).toBe("/sign-in?next=%2Fapply%2Fresidency");
    expect(signInPath("https://evil.example")).toBe("/sign-in?next=%2Fapply%2Flocal");
  });
});
