import { describe, expect, it } from "vitest";

import {
  applyChanges,
  checkChanges,
  isEditable,
  normaliseAnswer,
  sameAnswer,
} from "@/lib/admin/answer-edits";
import { applicationSections, type FieldView } from "@/lib/admin/application-view";
import type { Answers, Field } from "@/lib/forms/engine";
import { localForm } from "@/lib/forms/local";
import { residencyForm } from "@/lib/forms/residency";
import { formContext } from "@/lib/forms/registry";

/*
 * Leads correcting sent answers: what can change, how changes are checked, and how
 * the page marks a changed field (lib/admin/answer-edits.ts).
 */

const ctx = formContext([]);
const field = (step: string, name: string): Field =>
  localForm.steps.find((s) => s.id === step)!.fields.find((f) => f.name === name)!;

const sent: Answers = {
  you: {
    fullName: "Passang Dorjee",
    email: "",
    phone: "9000000101",
    location: "Gangtok",
    linkedin: "",
  },
  business: { businessName: "Hillside Woodworks", stage: "growing", building: "Chairs." },
  help: { areas: ["operations", "market-and-sales"] },
  commitment: { hours: "yes", sessions: "yes", consent: true },
};

describe("what a lead can change", () => {
  it("every answer the founder typed or chose", () => {
    const kinds = localForm.steps
      .flatMap((s) => s.fields)
      .filter((f) => !isEditable(f))
      .map((f) => f.name);
    expect(kinds).toEqual(["consent"]);
  });

  it("not co-founders, which are invitations", () => {
    const cofounders = residencyForm.steps
      .flatMap((s) => s.fields)
      .find((f) => f.kind === "cofounders")!;
    expect(isEditable(cofounders)).toBe(false);
  });
});

describe("comparing answers", () => {
  it("trims text, and a missing answer equals an empty one", () => {
    expect(normaliseAnswer(field("you", "fullName"), "  Passang  ")).toBe("Passang");
    expect(sameAnswer(field("you", "email"), undefined, "  ")).toBe(true);
  });

  it("ticked options compare in form order", () => {
    const areas = field("help", "areas");
    expect(normaliseAnswer(areas, ["operations", "market-and-sales"])).toEqual([
      "market-and-sales",
      "operations",
    ]);
    expect(
      sameAnswer(areas, ["operations", "market-and-sales"], ["market-and-sales", "operations"]),
    ).toBe(true);
  });
});

describe("checking changes", () => {
  it("keeps real changes, normalised, and drops unchanged ones", () => {
    const { changes, errors } = checkChanges(
      localForm,
      sent,
      [
        { step: "you", field: "email", value: " passang@example.com " },
        { step: "you", field: "phone", value: "9000000101" },
        { step: "help", field: "areas", value: ["market-and-sales", "operations"] },
      ],
      ctx,
    );
    expect(errors).toEqual({});
    expect(changes).toEqual([
      { step: "you", field: "email", value: "passang@example.com", private: false },
    ]);
  });

  it("checks each changed answer with the form's rules", () => {
    const { errors } = checkChanges(
      localForm,
      sent,
      [
        { step: "you", field: "email", value: "not an email" },
        { step: "you", field: "fullName", value: "" },
        { step: "business", field: "stage", value: "unicorn" },
        { step: "you", field: "linkedin", value: "" },
      ],
      ctx,
    );
    expect(errors).toEqual({
      "you.email": "Enter an email address like name@example.com.",
      "you.fullName": "Please answer this question.",
      "business.stage": "Choose one of the options.",
    });
  });

  it("checks a change to a step the founder left out entirely", () => {
    const { errors } = checkChanges(
      localForm,
      { you: { fullName: "Only a name" } },
      [
        { step: "help", field: "goal", value: "Grow" },
        { step: "business", field: "teamSize", value: "a hundred" },
      ],
      ctx,
    );
    expect(errors).toEqual({ "business.teamSize": "Choose one of the options." });
  });

  it("ignores blank answers it was not asked to change", () => {
    const blank: Answers = { you: { fullName: "", email: "", phone: "", location: "" } };
    const { changes, errors } = checkChanges(
      localForm,
      blank,
      [{ step: "you", field: "fullName", value: "Rebuilt Name" }],
      ctx,
    );
    expect(errors).toEqual({});
    expect(changes).toHaveLength(1);
  });

  it("refuses consent, and fields the form does not have", () => {
    const { changes, errors } = checkChanges(
      localForm,
      sent,
      [
        { step: "commitment", field: "consent", value: false },
        { step: "you", field: "nickname", value: "P" },
      ],
      ctx,
    );
    expect(changes).toEqual([]);
    expect(Object.keys(errors)).toEqual(["commitment.consent", "you.nickname"]);
  });

  it("writes changes into the answers, leaving the rest", () => {
    const next = applyChanges(sent, [{ step: "you", field: "email", value: "p@example.com" }]);
    expect(next.you).toMatchObject({ email: "p@example.com", fullName: "Passang Dorjee" });
    expect(next.business).toBe(sent.business);
    expect(
      localForm.promote(applyChanges(sent, [{ step: "you", field: "fullName", value: "New" }]))
        .applicant_name,
    ).toBe("New");
  });
});

describe("the page", () => {
  const now: Answers = applyChanges(sent, [
    { step: "you", field: "email", value: "p@example.com" },
    { step: "help", field: "areas", value: ["finance-and-compliance"] },
  ]);
  const edits = [
    { step: "you", field: "email", before: "", by: "Lea", at: "21 Dec 2026, 3:00 pm" },
    {
      step: "help",
      field: "areas",
      before: ["operations", "market-and-sales"],
      by: "Lea",
      at: "21 Dec 2026, 3:00 pm",
    },
    {
      step: "help",
      field: "areas",
      before: ["market-and-sales"],
      by: "you",
      at: "21 Dec 2026, 3:05 pm",
    },
    // Changed, then changed back: no longer differs from what was sent.
    { step: "you", field: "location", before: "Gangtok", by: "Lea", at: "21 Dec 2026, 3:00 pm" },
    { step: "you", field: "location", before: "Namchi", by: "Lea", at: "21 Dec 2026, 3:01 pm" },
  ];
  const fields = (isLead: boolean): FieldView[] =>
    applicationSections("local", now, { ctx, consentedAt: null, isLead, edits }).flatMap(
      (s) => s.fields,
    );
  const of = (name: string, isLead = false) => fields(isLead).find((f) => f.name === name)!;

  it("marks a changed field with the answer as sent and the latest editor", () => {
    expect(of("email").edited).toEqual({ sentAs: null, by: "Lea", at: "21 Dec 2026, 3:00 pm" });
    expect(of("areas").edited).toEqual({
      sentAs: "Market and sales, Operations",
      by: "you",
      at: "21 Dec 2026, 3:05 pm",
    });
  });

  it("drops the mark when an answer is changed back", () => {
    expect(of("location").edited).toBeNull();
  });

  it("gives leads what they need to edit, and reviewers nothing", () => {
    expect(of("email", true).edit).toMatchObject({ kind: "email", value: "p@example.com" });
    expect(of("stage", true).edit?.options).toHaveLength(4);
    expect(of("building", true).edit).toMatchObject({ kind: "longText", words: 80 });
    expect(of("consent", true).edit).toBeNull();
    expect(fields(false).every((f) => f.edit === null)).toBe(true);
  });
});
