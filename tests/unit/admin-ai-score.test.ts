import { describe, expect, it } from "vitest";

import { AI_CRITERIA, aiScore, type AiRatings } from "@/lib/admin/ai-score";
import {
  buildDraftRows,
  buildListRows,
  defaultFilters,
  visibleRows,
  type AiSource,
  type ListSource,
} from "@/lib/admin/list";
import type { Answers } from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";

const rate = (n: number, extra: Partial<AiRatings> = {}): AiRatings => ({
  proof: n,
  founder: n,
  offer: n,
  fit: n,
  growth: n,
  ...extra,
});
const answers = (
  stage: string,
  { started = "1-3", hours = "yes", sessions = "yes" } = {},
): Answers => ({ business: { stage, started }, commitment: { hours, sessions } });

describe("the AI Score", () => {
  it("runs from 0 to 100", () => {
    expect(aiScore(answers("growing"), rate(4)).score).toBe(100);
    expect(aiScore(answers("idea", { hours: "no", sessions: "no" }), rate(0)).score).toBe(0);
    expect(aiScore({}, rate(0)).score).toBe(0);
  });

  it("adds the ratings, stage and commitment, and shows how", () => {
    const { score, parts } = aiScore(answers("selling", { sessions: "not-sure" }), {
      proof: 3,
      founder: 2,
      offer: 4,
      fit: 1,
      growth: 0,
    });
    // 12 + 11.25 + 10 + 15 + 5 + 0 + 2.5
    expect(score).toBe(55.8);
    expect(parts.map((p) => p.points)).toEqual([12, 11.25, 10, 15, 5, 0, 2.5]);
    expect(parts.reduce((sum, p) => sum + p.of, 0)).toBe(100);
  });

  it("gives points for every stage the form offers", () => {
    const stage = getForm("local")
      .steps.flatMap((s) => s.fields)
      .find((f) => f.name === "stage");
    const values = stage && "options" in stage ? stage.options.map((o) => o.value) : [];
    const points = values.map((v) => aiScore(answers(v), rate(0)).parts[0]!.points);
    expect(points).toEqual([0, 6, 12, 15]);
  });

  it("treats a business that has not started as an idea, whatever stage it ticked", () => {
    const result = aiScore(answers("growing", { started: "not-yet" }), rate(2));
    expect(result.parts[0]!.points).toBe(0);
    expect(result.route).toBe("idea");
  });
});

describe("the suggested next step", () => {
  it.each([
    ["call", "early", rate(3)], // 71
    ["call", "idea", rate(3)], // 65: a strong idea still gets a call
    ["idea", "idea", rate(2)],
    ["short", "early", rate(2)], // 51
    ["message", "early", rate(1)], // 31
    ["short", "selling", rate(0)], // 17, but they say they sell regularly
    ["short", "growing", rate(0)],
  ] as const)("is %s for %s", (route, stage, ratings) => {
    expect(aiScore(answers(stage), ratings).route).toBe(route);
  });

  it("changes at 60 and at 45", () => {
    const noTime = { hours: "no", sessions: "no" };
    const at = (stage: string, ratings: AiRatings, options = {}) => {
      const { score, route } = aiScore(answers(stage, options), ratings);
      return [score, route];
    };
    expect(at("growing", rate(2))).toEqual([60, "call"]);
    expect(at("growing", rate(2, { growth: 1 }))).toEqual([57.5, "short"]);
    expect(at("early", rate(2), noTime)).toEqual([46, "short"]);
    expect(at("early", rate(2, { growth: 1 }), noTime)).toEqual([43.5, "message"]);
  });

  it("uses criteria that add up to 80 of the 100 points", () => {
    expect(AI_CRITERIA.reduce((sum, c) => sum + c.points, 0)).toBe(80);
  });
});

describe("the AI Score in the list", () => {
  const source = (id: string, ai?: AiSource, extra: Partial<ListSource> = {}): ListSource => ({
    id,
    created_at: `2026-12-1${id}T10:00:00Z`,
    submitted_at: `2026-12-1${id}T10:00:00Z`,
    answers: answers("early"),
    decision: "in_review",
    duplicate_of: null,
    stepped_aside: false,
    reviews_done: 0,
    score: null,
    ai,
    ...extra,
  });
  const scored = (n: number): AiSource => ({ ratings: rate(n), confidence: "high" });
  const rows = buildListRows("local", [
    source("1"),
    source("2", scored(1)),
    source("3"),
    source("4", scored(3)),
    source("5", scored(4), { decision: "duplicate" }),
  ]);
  const ids = (patch: Partial<typeof defaultFilters>) =>
    visibleRows(rows, { ...defaultFilters, ...patch }).map((r) => r.id);

  it("shows the score and next step", () => {
    expect(rows.map((r) => r.ai)).toEqual([
      null,
      { score: 31, route: "message", confidence: "high" },
      null,
      { score: 71, route: "call", confidence: "high" },
      null, // a duplicate: the kept application has the score
    ]);
  });

  it("sorts the highest first, with missing scores last in sent order", () => {
    expect(ids({ sort: "ai" })).toEqual(["4", "2", "1", "3"]);
  });

  it("sorts the lowest first, still with missing scores last", () => {
    expect(ids({ sort: "ai-low" })).toEqual(["2", "4", "1", "3"]);
  });

  it("filters by next step", () => {
    expect(ids({ route: ["call"] })).toEqual(["4"]);
    expect(ids({ route: ["message"] })).toEqual(["2"]);
    expect(ids({ route: ["idea"] })).toEqual([]);
    expect(ids({ route: ["call", "message"] }).sort()).toEqual(["2", "4"]);
  });

  it("never gives a draft one, and never filters drafts by it", () => {
    const drafts = buildDraftRows("local", [
      {
        id: "d",
        created_at: "2026-12-20T10:00:00Z",
        answers: answers("growing"),
        answers_updated_at: "2026-12-20T10:00:00Z",
        application_reminders: [],
      },
    ]);
    expect(drafts[0]!.ai).toBeNull();
    expect(visibleRows(drafts, { ...defaultFilters, tab: "draft", route: ["call"] })).toHaveLength(
      1,
    );
  });
});
