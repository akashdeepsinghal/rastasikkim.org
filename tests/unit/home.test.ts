import { describe, expect, it } from "vitest";

import { factItems, factText, isTbc } from "@/content/facts";
import { desks, hero, rey, timeline, tracks } from "@/content/home";
import { APPLY_HREF, applyCta, applyLink, footerColumns, primaryNav } from "@/content/site";
import { parseDateSpan, parseMonthSpan } from "@/lib/format";

describe("homepage content", () => {
  it("sends every Apply button to the one application", () => {
    expect(APPLY_HREF).toBe("/apply");
    expect(applyLink.href).toBe(APPLY_HREF);
    expect(applyCta).toEqual({ label: "Apply to RASTA", href: APPLY_HREF });
    expect(hero.primary).toEqual(applyCta);
  });

  it("has the new navigation and no second programme", () => {
    expect(primaryNav.map((l) => l.label)).toEqual([
      "The Programme",
      "Growth Tracks",
      "Our Story",
      "Rey Village",
      "Partners",
      "FAQ",
    ]);
    const links = [...primaryNav, ...footerColumns.flatMap((c) => c.links)];
    for (const link of links) {
      expect(link.label).not.toMatch(/globally|residency/i);
      if ("href" in link) expect(link.href).not.toMatch(/residency/);
    }
  });

  it("describes the five confirmed growth tracks, separately from the desks", () => {
    expect(tracks.items.map((t) => t.name)).toEqual(factItems("tracks"));
    for (const track of tracks.items) expect(track.challenges.length).toBeGreaterThan(0);
  });

  it("explains every confirmed support desk", () => {
    const details: Record<string, string> = desks.details;
    for (const desk of factItems("desks") ?? []) expect(details[desk], desk).toBeTruthy();
  });

  it("dates every milestone from a confirmed fact", () => {
    for (const m of timeline.milestones) {
      const when = factText(m.date);
      expect(isTbc(when), m.label).toBe(false);
      expect(parseDateSpan(when) ?? parseMonthSpan(when), m.label).not.toBeNull();
    }
  });

  it("keeps Rey free of application, residency and eligibility copy", () => {
    expect(JSON.stringify(rey)).not.toMatch(/apply|residen|eligib|international|price/i);
  });
});

describe("parseMonthSpan", () => {
  it("covers whole months", () => {
    expect(parseMonthSpan("March 2027")).toEqual({ start: "2027-03-01", end: "2027-03-31" });
    expect(parseMonthSpan("January to March 2027")).toEqual({
      start: "2027-01-01",
      end: "2027-03-31",
    });
    expect(parseMonthSpan("February 2028")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
  });

  it("returns null for anything else, and exact dates never accept a bare month", () => {
    for (const text of ["15 March 2027", "Smarch 2027", "March to January 2027", "Soon"]) {
      expect(parseMonthSpan(text), text).toBeNull();
    }
    expect(parseDateSpan("March 2027")).toBeNull();
  });
});

describe("parseDateSpan", () => {
  it("reads single dates and ranges", () => {
    expect(parseDateSpan("4 January 2027")).toEqual({ start: "2027-01-04", end: "2027-01-04" });
    expect(parseDateSpan("4 January to 15 March 2027")).toEqual({
      start: "2027-01-04",
      end: "2027-03-15",
    });
    expect(parseDateSpan("28 December 2026 to 2 January 2027")).toEqual({
      start: "2026-12-28",
      end: "2027-01-02",
    });
  });

  it("returns null for anything else", () => {
    expect(parseDateSpan("[TBC: a date]")).toBeNull();
    expect(parseDateSpan("Soon")).toBeNull();
    expect(parseDateSpan("40 Smarch 2027")).toBeNull();
  });
});
