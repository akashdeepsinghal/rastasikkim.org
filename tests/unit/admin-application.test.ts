import { describe, expect, it } from "vitest";

import fixture from "../../fixtures/applications.sample.json";
import { applicationSections, type FieldView } from "@/lib/admin/application-view";
import { isLongTitle, longAnswer, safeLink, whatsappNumber } from "@/lib/admin/display";
import type { Answers } from "@/lib/forms/engine";
import { localForm } from "@/lib/forms/local";
import { formContext } from "@/lib/forms/registry";

type FixtureRow = (typeof fixture)[number];
const rowOf = (prefix: string) => (fixture as FixtureRow[]).find((r) => r.id.startsWith(prefix))!;
const answersOf = (prefix: string) => JSON.parse(rowOf(prefix).answers) as Answers;
const ctx = formContext([]);

function sectionsOf(prefix: string, isLead = true) {
  const row = rowOf(prefix);
  return applicationSections("local", answersOf(prefix), {
    ctx,
    consentedAt: row.consented_at,
    isLead,
  });
}
const fields = (prefix: string): FieldView[] => sectionsOf(prefix).flatMap((s) => s.fields);
const fieldOf = (prefix: string, name: string) => fields(prefix).find((f) => f.name === name)!;

describe("phone numbers", () => {
  it.each([
    ["9000000101", "919000000101"],
    ["90000 00101", "919000000101"],
    ["9000-000-101", "919000000101"],
    ["09000000101", "919000000101"],
    ["+91 90000 00101", "919000000101"],
    ["+977 98012 34567", "9779801234567"],
  ])("%s links to WhatsApp as %s", (typed, digits) => {
    expect(whatsappNumber(typed)).toBe(digits);
  });

  it.each(["12345", "call me", "900000010"])("%s is shown as typed, with no link", (typed) => {
    expect(whatsappNumber(typed)).toBeNull();
  });
});

describe("links", () => {
  it("adds https:// and shows a short address", () => {
    expect(safeLink("instagram.com/hillside.example/")).toEqual({
      href: "https://instagram.com/hillside.example/",
      text: "instagram.com/hillside.example",
    });
  });

  it("hides tracking parameters in the text, not in the link", () => {
    const link = safeLink("https://www.example.com/shop?utm_source=ig&fbclid=x&item=3");
    expect(link?.text).toBe("example.com/shop?item=3");
    expect(link?.href).toContain("utm_source=ig");
  });

  it.each([
    "javascript:alert(1)",
    "ftp://files.example.com",
    "data:text/html,hi",
    "not a link",
    "localhost",
  ])("refuses %s", (value) => {
    expect(safeLink(value)).toBeNull();
  });
});

describe("long answers", () => {
  it("over 110 words: the first 70 as typed, and the total", () => {
    const building = answersOf("efe9218d").business!.building as string;
    const { words, preview } = longAnswer(building);
    expect(words).toBeGreaterThan(110);
    expect(preview!.endsWith("…")).toBe(true);
    expect(preview!.slice(0, -1).trim().split(/\s+/)).toHaveLength(70);
    // Never rewritten: the preview is the start of what they typed, line breaks and all.
    expect(building.startsWith(preview!.slice(0, -1))).toBe(true);
    expect(preview).toContain("\n\n");
  });

  it("110 words or fewer: shown whole", () => {
    expect(longAnswer("one two three")).toEqual({ words: 3, preview: null });
  });
});

describe("titles", () => {
  it("a business name over 44 characters gets the smaller title", () => {
    expect(isLongTitle(rowOf("2ff9864d").organisation_name!)).toBe(true);
    expect(isLongTitle("Hillside Furniture Repair")).toBe(false);
  });
});

describe("the application page, from the form config", () => {
  it("shows all 18 local fields, with the form's labels, blank ones included", () => {
    const all = fields("4e779d4f");
    expect(all).toHaveLength(18);
    expect(all.map((f) => f.label)).toEqual(
      localForm.steps.flatMap((s) => s.fields.map((f) => f.label)),
    );
    // The application with no contact details: those fields are blank, not missing.
    for (const name of ["fullName", "email", "phone", "location", "linkedin"]) {
      expect(fieldOf("4e779d4f", name)).toMatchObject({ value: null });
    }
  });

  it("uses the admin's section names", () => {
    expect(sectionsOf("efe9218d").map((s) => s.title)).toEqual([
      "About the founder",
      "About the business",
      "What they need help with",
      "Commitment",
    ]);
  });

  it("email, phone, LinkedIn and website", () => {
    expect(fieldOf("efe9218d", "email")).toMatchObject({
      kind: "email",
      value: "passang1@example.com",
    });
    expect(fieldOf("efe9218d", "phone")).toMatchObject({ kind: "phone", whatsapp: "919000000101" });
    expect(fieldOf("51a64eb7", "linkedin")).toMatchObject({ kind: "link", text: "View profile" });
    expect(fieldOf("efe9218d", "link")).toMatchObject({
      kind: "link",
      text: "instagram.com/hillside.example",
    });
  });

  it("option labels from the form config, and help areas in form order", () => {
    expect(fieldOf("efe9218d", "stage")).toMatchObject({ value: "Growing, and ready to do more" });
    expect(fieldOf("efe9218d", "areas")).toMatchObject({
      name: "areas",
      step: "help",
      kind: "tags",
      label: "Which areas would you like help with?",
      values: [
        "Market and sales",
        "Operations",
        "Finance and compliance",
        "People and leadership",
        "Funding readiness",
      ],
    });
  });

  it("commitment answers other than Yes are marked", () => {
    expect(fieldOf("438c0f30", "hours")).toMatchObject({ value: "I'm not sure yet", warn: true });
    expect(fieldOf("438c0f30", "sessions")).toMatchObject({ value: "Yes", warn: false });
  });

  it("consent shows when it was given, in India time", () => {
    expect(fieldOf("efe9218d", "consent")).toMatchObject({ value: "Yes, 13 Dec 2026, 1:33 pm" });
  });

  it("long answers carry their word count and preview", () => {
    const building = fieldOf("efe9218d", "building");
    expect(building.kind).toBe("long");
    if (building.kind === "long") {
      expect(building.words).toBeGreaterThan(110);
      expect(building.preview).not.toBeNull();
    }
  });
});

describe("residency applications", () => {
  const answers: Answers = {
    startup: {
      startupName: "Cloud Kitchen",
      sector: "food",
      sectorOther: "Leftover from an earlier choice",
    },
    logistics: { needs: "Ground floor room, please" },
  };
  const residency = (isLead: boolean) =>
    applicationSections("residency", answers, { ctx, consentedAt: null, isLead }).flatMap(
      (s) => s.fields,
    );

  it("hide conditional fields the founder never saw", () => {
    expect(residency(true).some((f) => f.name === "sectorOther")).toBe(false);
  });

  it("show private fields to leads only", () => {
    expect(residency(true).some((f) => f.name === "needs")).toBe(true);
    expect(residency(false).some((f) => f.name === "needs")).toBe(false);
  });
});
