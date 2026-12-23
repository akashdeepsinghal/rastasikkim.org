/*
 * One application as plain text, for "Copy details" and "Download" on the
 * application page. Built from what the page already shows this person, so private
 * fields stay with leads. It holds the founder's answers and the record only: the
 * team's checks, scores, decision and history stay in the admin. Pure and tested.
 */
import type { ApplicationDetail } from "@/lib/admin/application";
import type { FieldView } from "@/lib/admin/application-view";

type Source = Pick<
  ApplicationDetail,
  "id" | "business" | "founder" | "place" | "draft" | "sections" | "record"
>;

const NOT_GIVEN = "Not given";

/** The whole answer: long answers in full, and links as typed. */
function answerText(field: FieldView): string {
  switch (field.kind) {
    case "tags":
      return field.values.join(", ") || NOT_GIVEN;
    case "people":
      return field.people.join("\n") || NOT_GIVEN;
    default:
      return field.value ?? NOT_GIVEN;
  }
}

function fieldText(field: FieldView): string {
  const lines = [field.label, answerText(field)];
  if (field.edited) {
    const { by, at, sentAs } = field.edited;
    lines.push(`(Edited by ${by}, ${at}. Sent as: ${sentAs ?? NOT_GIVEN})`);
  }
  return lines.join("\n");
}

export function applicationText(a: Source): string {
  const who = [a.founder ?? "Name not given", a.place].filter(Boolean).join(", ");
  const blocks = [
    [
      a.business ?? "Business name not given",
      who,
      ...(a.draft ? ["Draft, not sent yet"] : []),
    ].join("\n"),
    ...a.sections.flatMap((s) => [`== ${s.title} ==`, ...s.fields.map(fieldText)]),
    "== Application record ==",
    // `copy` is the full value where the page shows a short one (the application ID).
    a.record.map((row) => `${row.label}: ${row.copy ?? row.value}`).join("\n"),
    "Times are India time.",
  ];
  return `${blocks.join("\n\n")}\n`;
}

/** "rasta-hillside-furniture-1a2b3c4d.txt": the ID keeps same-named businesses apart. */
export function applicationFileName(a: Pick<Source, "id" | "business">): string {
  const name = (a.business ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 50)
    .replace(/^-+|-+$/g, "");
  return ["rasta", name || "application", a.id.slice(0, 8)].join("-") + ".txt";
}
