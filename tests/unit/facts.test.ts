import { describe, expect, it } from "vitest";

import {
  factCount,
  factItems,
  facts,
  factText,
  factUrl,
  isTbc,
  tbc,
  type FactKey,
  type ListFactKey,
  type TextFactKey,
} from "@/content/facts";

const entries = Object.entries(facts) as [FactKey, (typeof facts)[FactKey]][];
const textKeys = entries.filter(([, f]) => f.kind === "text").map(([k]) => k as TextFactKey);
const listKeys = entries.filter(([, f]) => f.kind === "list").map(([k]) => k as ListFactKey);

describe("content/facts", () => {
  it.each(entries)("%s has a label, a source and an ISO asOf date", (_key, fact) => {
    expect(fact.label.trim()).not.toBe("");
    expect(fact.source.trim()).not.toBe("");
    expect(fact.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(fact.asOf))).toBe(false);
  });

  it("never stores a placeholder as a value", () => {
    for (const [, fact] of entries) {
      const values = fact.kind === "text" ? [fact.value] : fact.items;
      for (const value of values) expect(isTbc(value)).toBe(false);
    }
  });

  it("gives every confirmed fact a value", () => {
    for (const [key, fact] of entries) {
      if (!fact.confirmed) continue;
      if (fact.kind === "text") expect(fact.value.trim(), key).not.toBe("");
      else expect(fact.items.length, key).toBeGreaterThan(0);
    }
  });

  it("renders confirmed text facts as written and the rest as [TBC: label]", () => {
    for (const key of textKeys) {
      const fact = facts[key];
      const expected = fact.confirmed && fact.value ? fact.value : tbc(fact.label);
      expect(factText(key)).toBe(expected);
    }
  });

  // Labels may name candidate values ("50 or 60") for reviewers, but only ever
  // inside a TBC marker, which cannot reach production.
  it("never renders an unconfirmed value as fact", () => {
    for (const key of textKeys) {
      if (!facts[key].confirmed) expect(isTbc(factText(key)), key).toBe(true);
    }
    for (const key of listKeys) {
      if (!facts[key].confirmed) expect(factItems(key)).toBeNull();
    }
  });

  it("counts confirmed lists in words", () => {
    expect(factCount("desks")).toBe("seven");
    expect(factCount("tracks")).toBe("five");
    expect(factCount("stages", "digits")).toBe("6");
  });

  it("lists the confirmed meetups", () => {
    expect(factCount("meetups")).toBe("three");
    expect(factItems("meetups")).toContain("Entrepreneurs Coffee Meetup at Sikkim Coffee");
  });

  it("only returns links for confirmed http(s) URLs", () => {
    expect(factUrl("nomadSikkimUrl")).toBe("https://www.nomadsikkim.org/");
    expect(factUrl("sarvahiteyUrl")).toBe("https://sarvahitey.org/");
    expect(factUrl("reyMapUrl")).toBeNull();
    expect(factUrl("runBy")).toBeNull();
  });

  it("keeps facts without an agreed source unconfirmed", () => {
    // Sources disagree (Yakten families and rooms) or none states them yet.
    const open: TextFactKey[] = ["yaktenRooms", "eligibility", "decisionTimeline", "travelRoutes"];
    for (const key of open) expect(isTbc(factText(key)), key).toBe(true);
  });

  it("states the programme dates the team confirmed", () => {
    expect(factText("applicationsOpenDate")).toBe("14 December 2026");
    expect(factText("applicationDeadline")).toBe("28 December 2026");
    expect(factText("resultsDate")).toBe("6 January 2027");
    expect(factText("cohortStartDate")).toBe("9 January 2027");
    expect(factText("sikkimCohortDates")).toBe("January to March 2027");
    expect(factText("summitDate")).toBe("March 2027");
  });

  it("never names a day for the summit", () => {
    for (const key of textKeys) expect(factText(key), key).not.toMatch(/\b15 March\b/);
  });

  it("never mentions the old 1 January start", () => {
    for (const key of textKeys) expect(factText(key), key).not.toMatch(/\b1 January\b/);
  });

  it("states that there is no fee and no equity", () => {
    expect(factText("programmeFee")).toBe("No programme fee");
    expect(factText("equity")).toBe("No equity taken");
  });
});
