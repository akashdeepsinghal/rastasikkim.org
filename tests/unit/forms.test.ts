import { describe, expect, it } from "vitest";

import {
  countWords,
  displayValue,
  draftStepSchema,
  findStep,
  validateApplication,
  withScheme,
  type Answers,
} from "@/lib/forms/engine";
import { formContext } from "@/lib/forms/registry";
import { residencyForm } from "@/lib/forms/residency";

const noCohorts = formContext([]);
const withCohort = formContext([
  { value: "c0000000-0000-4000-8000-000000000001", label: "Cohort A" },
]);

function validResidency(): Answers {
  return {
    founders: {
      fullName: "Asha Rai",
      city: "Bengaluru",
      country: "IN",
      linkedin: "linkedin.com/in/asha",
      background: "Built two products.",
      builtSomething: "",
      cofounders: [],
      whoBuilds: "We do.",
    },
    startup: {
      startupName: "Mountain Labs",
      oneLiner: "Booking software for homestays",
      description: "A booking tool.",
      website: "",
      productLink: "",
      demoVideo: "",
      sector: "software",
      sectorOther: "",
      entity: "no",
      entityCountry: "",
    },
    progress: {
      stage: "prototype",
      timeOnIt: "Six months.",
      traction: "",
      funding: "",
      fundingAmount: "",
    },
    vision: { whyProblem: "Hosts lose bookings.", fiveYears: "Across the Himalaya." },
    why: {
      whyRey: "Focus.",
      wantFromCommunity: ["peers", "mentors"],
      wantOther: "",
      desks: ["technology"],
      contribution: "Teach digital listings.",
      interns: "yes",
    },
    logistics: {
      cohortId: "",
      when: "March",
      weeks: "8",
      people: "2",
      needs: "",
      otherPrograms: "",
    },
    final: { video: "", heardFrom: "linkedin", referredBy: "", consent: true },
  };
}

const paths = (answers: Answers, ctx = noCohorts) =>
  validateApplication(residencyForm, answers, ctx).map((i) => `${i.step}.${i.path}`);

describe("form engine helpers", () => {
  it("counts words", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  one two\nthree  ")).toBe(3);
  });

  it("adds a scheme to bare web addresses", () => {
    expect(withScheme("linkedin.com/in/x")).toBe("https://linkedin.com/in/x");
    expect(withScheme("http://a.b")).toBe("http://a.b");
  });
});

describe("draft schema (autosave)", () => {
  const founders = findStep(residencyForm, "founders")!;

  it("saves half-typed answers", () => {
    const result = draftStepSchema(founders).safeParse({ fullName: "As", linkedin: "linked" });
    expect(result.success).toBe(true);
  });

  it("drops keys the form does not ask for", () => {
    const result = draftStepSchema(founders).safeParse({ fullName: "Asha", status: "accepted" });
    expect(result.success && result.data).toEqual({ fullName: "Asha" });
  });

  it("rejects the wrong shapes and oversized answers", () => {
    expect(draftStepSchema(founders).safeParse({ fullName: ["x"] }).success).toBe(false);
    expect(draftStepSchema(founders).safeParse({ background: "x".repeat(10_001) }).success).toBe(
      false,
    );
    expect(
      draftStepSchema(founders).safeParse({
        cofounders: Array.from({ length: 5 }, () => ({ name: "a" })),
      }).success,
    ).toBe(false);
  });
});

describe("residency schema (submit)", () => {
  it("accepts a complete application", () => {
    expect(paths(validResidency())).toEqual([]);
  });

  it("names each missing required answer by step and field", () => {
    const answers = validResidency();
    answers.founders!.fullName = "";
    answers.vision = {};
    expect(paths(answers)).toEqual(["founders.fullName", "vision.whyProblem", "vision.fiveYears"]);
  });

  it("lets optional answers stay empty", () => {
    const answers = validResidency();
    answers.founders!.builtSomething = "";
    answers.final!.video = "";
    expect(paths(answers)).toEqual([]);
  });

  it("checks formats", () => {
    const answers = validResidency();
    answers.founders!.linkedin = "not a link";
    answers.startup!.oneLiner = "x".repeat(51);
    answers.logistics!.weeks = "0";
    expect(paths(answers)).toEqual(["founders.linkedin", "startup.oneLiner", "logistics.weeks"]);
  });

  it("requires a field only while it is shown", () => {
    const answers = validResidency();
    answers.startup!.entity = "yes";
    expect(paths(answers)).toEqual(["startup.entityCountry"]);
    answers.startup!.sector = "other";
    expect(paths(answers)).toContain("startup.sectorOther");
  });

  it("asks when someone could come while no cohort is open, and for a cohort once one is", () => {
    const answers = validResidency();
    answers.logistics!.when = "";
    expect(paths(answers)).toEqual(["logistics.when"]);
    expect(paths(answers, withCohort)).toEqual(["logistics.cohortId"]);
    answers.logistics!.cohortId = "not-a-cohort";
    expect(paths(answers, withCohort)).toEqual(["logistics.cohortId"]);
    answers.logistics!.cohortId = "c0000000-0000-4000-8000-000000000001";
    expect(paths(answers, withCohort)).toEqual([]);
  });

  it("requires consent", () => {
    const answers = validResidency();
    answers.final!.consent = false;
    expect(paths(answers)).toEqual(["final.consent"]);
  });

  it("checks each co-founder and rejects duplicates", () => {
    const answers = validResidency();
    answers.founders!.cofounders = [
      { name: "Bina", email: "bina@example.com", linkedin: "", role: "CTO" },
      { name: "", email: "not-an-email", linkedin: "", role: "" },
    ];
    expect(paths(answers)).toEqual(["founders.cofounders.1.name", "founders.cofounders.1.email"]);
    answers.founders!.cofounders = [
      { name: "Bina", email: "bina@example.com", linkedin: "", role: "" },
      { name: "B", email: "BINA@example.com", linkedin: "", role: "" },
    ];
    expect(paths(answers)).toEqual(["founders.cofounders"]);
  });

  it("copies the admin columns out of the answers", () => {
    expect(residencyForm.promote(validResidency())).toEqual({
      applicant_name: "Asha Rai",
      organisation_name: "Mountain Labs",
      phone: null,
      cohort_id: null,
      consented: true,
    });
  });
});

describe("display", () => {
  const why = findStep(residencyForm, "why")!;
  const wants = why.fields.find((f) => f.name === "wantFromCommunity")!;
  const desks = why.fields.find((f) => f.name === "desks")!;

  it("shows option labels, not stored values", () => {
    expect(displayValue(wants, ["peers", "mentors"], noCohorts)).toBe("Other founders, Mentors");
    expect(displayValue(desks, ["hr-and-interns"], noCohorts)).toBe("HR and interns");
  });

  it("returns null for empty answers", () => {
    expect(displayValue(wants, [], noCohorts)).toBeNull();
  });
});
