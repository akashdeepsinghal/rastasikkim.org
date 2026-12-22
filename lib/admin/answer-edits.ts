/*
 * Leads correcting a sent application's answers. Pure and client-safe: the server
 * action checks with it, and the page uses it to tell whether a field still differs
 * from what the founder sent.
 *
 * Each changed field is checked with the form's own rules (lib/forms/engine.ts), so
 * a corrected email must be an email and a required answer cannot be emptied. Other
 * fields in the step are not checked: a lead may fix one blank answer without
 * filling in the rest.
 */
import {
  findStep,
  stepDefaults,
  strictStepSchema,
  type Answers,
  type Field,
  type FieldKind,
  type FormContext,
  type FormDefinition,
} from "@/lib/forms/engine";

/**
 * What a lead can change. Not consent (the founder's own agreement) and not
 * co-founders (they are invitations, kept in their own table).
 */
const EDITABLE: ReadonlySet<FieldKind> = new Set<FieldKind>([
  "text",
  "email",
  "tel",
  "url",
  "longText",
  "select",
  "radio",
  "multi",
  "number",
  "country",
  "cohort",
]);

export function isEditable(field: Field): boolean {
  return EDITABLE.has(field.kind);
}

/** "you.email": one field of one step. */
export function fieldKey(step: string, field: string): string {
  return `${step}.${field}`;
}

export type AnswerChange = { step: string; field: string; value: unknown };

/** A checked change, ready for admin_edit_answers. */
export type CheckedChange = AnswerChange & { private: boolean };

/** The value as it would be saved: text trimmed, ticked options in form order. */
export function normaliseAnswer(field: Field, value: unknown): unknown {
  if (field.kind === "multi") {
    const ticked = Array.isArray(value) ? value : [];
    return field.options.map((o) => o.value).filter((v) => ticked.includes(v));
  }
  return typeof value === "string" ? value.trim() : "";
}

/** True when two answers to a field mean the same (a missing answer equals an empty one). */
export function sameAnswer(field: Field, a: unknown, b: unknown): boolean {
  const x = normaliseAnswer(field, a);
  const y = normaliseAnswer(field, b);
  if (Array.isArray(x) && Array.isArray(y)) {
    return x.length === y.length && x.every((v, i) => v === y[i]);
  }
  return x === y;
}

/** The answers with the changes written in. */
export function applyChanges(answers: Answers, changes: readonly AnswerChange[]): Answers {
  const next: Answers = { ...answers };
  for (const { step, field, value } of changes) {
    next[step] = { ...next[step], [field]: value };
  }
  return next;
}

export type ChangeCheck = {
  /** Fields that really changed, normalised. */
  changes: CheckedChange[];
  /** By fieldKey: what is wrong with the new answer. */
  errors: Record<string, string>;
};

/** Checks a lead's changes against the form. Unchanged fields are dropped. */
export function checkChanges(
  form: FormDefinition,
  answers: Answers,
  input: readonly AnswerChange[],
  ctx: FormContext,
): ChangeCheck {
  const errors: Record<string, string> = {};
  const changes: CheckedChange[] = [];
  const seen = new Set<string>();

  for (const { step: stepId, field: name, value } of input) {
    const key = fieldKey(stepId, name);
    if (seen.has(key)) continue;
    seen.add(key);
    const field = findStep(form, stepId)?.fields.find((f) => f.name === name);
    if (!field || !isEditable(field)) {
      errors[key] = "This answer cannot be changed here.";
      continue;
    }
    const next = normaliseAnswer(field, value);
    if (sameAnswer(field, answers[stepId]?.[name], next)) continue;
    changes.push({ step: stepId, field: name, value: next, private: field.private === true });
  }

  // Check each changed field with the form's rules, against its step as it would be
  // saved (a field shown only for some answers needs the rest of its step).
  const merged = applyChanges(answers, changes);
  for (const stepId of new Set(changes.map((c) => c.step))) {
    const step = findStep(form, stepId)!;
    const names = new Set(changes.filter((c) => c.step === stepId).map((c) => c.field));
    // Every key present, as the form sends it: the step schema needs them all.
    const result = strictStepSchema(step, ctx).safeParse(stepDefaults(step, merged[stepId]));
    if (result.success) continue;
    for (const issue of result.error.issues) {
      const name = String(issue.path[0] ?? "");
      const key = fieldKey(stepId, name);
      if (names.has(name) && !errors[key]) errors[key] = issue.message;
    }
  }

  return { changes, errors };
}
