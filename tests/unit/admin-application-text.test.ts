import { describe, expect, it } from "vitest";

import fixture from "../../fixtures/applications.sample.json";
import { applicationFileName, applicationText } from "@/lib/admin/application-text";
import { applicationSections, type AnswerEditRow } from "@/lib/admin/application-view";
import type { Answers } from "@/lib/forms/engine";
import { localForm } from "@/lib/forms/local";
import { formContext } from "@/lib/forms/registry";

const row = fixture.find((r) => r.id.startsWith("efe9218d"))!;
const answers = JSON.parse(row.answers) as Answers;

function textOf(values: Answers, edits: AnswerEditRow[] = []) {
  return applicationText({
    id: row.id,
    business: "Test Business",
    founder: "Test Founder",
    place: "Gangtok",
    draft: null,
    sections: applicationSections("local", values, {
      ctx: formContext([]),
      consentedAt: null,
      isLead: true,
      edits,
    }),
    record: [{ label: "Application ID", value: row.id.slice(0, 8), copy: row.id }],
  });
}

describe("an application as text", () => {
  it("has every question, with long answers in full", () => {
    const text = textOf(answers);
    for (const field of localForm.steps.flatMap((s) => s.fields)) {
      expect(text).toContain(`${field.label}\n`);
    }
    // Over 110 words, so the page shortens it. The text must not.
    expect(text).toContain((answers.business!.building as string).trim());
    expect(text).toContain(`Application ID: ${row.id}`);
  });

  it("says Not given for blanks", () => {
    // Every field but consent, which reads "No".
    expect(textOf({}).match(/^Not given$/gm)).toHaveLength(17);
  });

  it("keeps the answer as sent beside a team edit", () => {
    const edits = [
      { step: "you", field: "location", before: "Mangan", by: "Asha", at: "21 Dec 2026, 4:00 pm" },
    ];
    const text = textOf({ ...answers, you: { ...answers.you, location: "Gangtok" } }, edits);
    expect(text).toContain("Gangtok\n(Edited by Asha, 21 Dec 2026, 4:00 pm. Sent as: Mangan)");
  });
});

describe("the file name", () => {
  it.each([
    ["Café Zen & Co.", "rasta-cafe-zen-co-efe9218d.txt"],
    ["../../etc", "rasta-etc-efe9218d.txt"],
    ["सिक्किम", "rasta-application-efe9218d.txt"],
    [null, "rasta-application-efe9218d.txt"],
  ])("%s becomes %s", (business, name) => {
    expect(applicationFileName({ id: row.id, business })).toBe(name);
  });
});
