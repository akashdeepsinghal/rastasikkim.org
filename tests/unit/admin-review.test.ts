import { describe, expect, it } from "vitest";

import {
  applicationScore,
  CRITERIA,
  emptyReview,
  isComplete,
  missingAnswers,
  reviewScore,
} from "@/lib/admin/review";

describe("scoring", () => {
  it("has the handoff's three criteria, each scored 1 to 4", () => {
    expect(CRITERIA.map((c) => c.name)).toEqual(["Founder", "Business", "Fit"]);
    for (const c of CRITERIA) expect(c.scale).toHaveLength(4);
    expect(CRITERIA[0].scale[3]).toBe("Exceptional drive, proven by what they have done");
  });

  it("needs all five answers before a review can be submitted", () => {
    expect(missingAnswers(emptyReview)).toBe(5);
    const almost = {
      founder: 3,
      business: 2,
      fit: 4,
      recommendation: "accept" as const,
      notes: "  ",
    };
    expect(missingAnswers(almost)).toBe(1);
    expect(isComplete(almost)).toBe(false);
    expect(isComplete({ ...almost, notes: "Strong buyers." })).toBe(true);
  });

  it("a review's score is its three scores averaged", () => {
    expect(reviewScore({ founder: 2, business: 3, fit: 3 })).toBeCloseTo(8 / 3);
    expect(reviewScore({ founder: 2, business: null, fit: 3 })).toBeNull();
  });

  it("the application score averages the reviews, to one decimal (as the database does)", () => {
    expect(
      applicationScore([
        { founder: 4, business: 4, fit: 4 },
        { founder: 2, business: 3, fit: 3 },
      ]),
    ).toBe(3.3);
    expect(applicationScore([{ founder: 3, business: 3, fit: 4 }])).toBe(3.3);
    expect(applicationScore([])).toBeNull();
  });
});
