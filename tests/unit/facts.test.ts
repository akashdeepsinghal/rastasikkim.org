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

  it("marks the count of an unconfirmed list as TBC", () => {
    expect(isTbc(factCount("meetups"))).toBe(true);
  });

  it("only returns links for confirmed http(s) URLs", () => {
    expect(factUrl("nomadSikkimUrl")).toBeNull();
    expect(factUrl("runBy")).toBeNull();
  });

  it("keeps the facts the plan marks as open unconfirmed", () => {
    // Plan section M: these need a team decision before they can ship.
    const open: TextFactKey[] = [
      "localFounderCount",
      "reyAdminName",
      "yaktenFamilies",
      "yaktenRooms",
      "cohortDates",
      "residencyStay",
      "contactEmail",
    ];
    for (const key of open) expect(isTbc(factText(key)), key).toBe(true);
  });
});
