import { z } from "zod";

/*
 * The application form engine. Each form (lib/forms/<type>.ts) is declared once
 * as steps of fields; from that one declaration come:
 *   - the strict Zod schema, used by the browser on "Next" and by the server on submit,
 *   - the lenient draft schema, used by autosave so half-typed answers still save,
 *   - the review screen and the admin view.
 * This module is shared by client and server, so it must stay free of server-only code.
 */

export type ApplicationType = "local" | "residency" | "host";

/** `short`: a few words for the admin list, where the full label would not fit. */
export type Option = { value: string; label: string; short?: string };

/** Show a field only when another field in the same step has one of these values. */
export type ShowWhen = { field: string; is: readonly string[] };

type FieldBase = {
  name: string;
  label: string;
  /** One line under the label. */
  help?: string;
  /** Optional fields are labelled "Optional" and may be left empty. */
  optional?: boolean;
  /** Visible only to admins (for example accessibility needs). */
  private?: boolean;
  showWhen?: ShowWhen;
  /** Only shown when the form context has open cohorts, or only when it has none. */
  cohorts?: "open" | "none";
};

export type Field =
  | (FieldBase & {
      kind: "text";
      maxLength?: number;
      autoComplete?: string;
      /** Show a character counter (for hard limits the plan sets, like the 50-character line). */
      counter?: boolean;
    })
  | (FieldBase & { kind: "email" })
  | (FieldBase & { kind: "tel" })
  | (FieldBase & { kind: "url"; placeholder?: string })
  | (FieldBase & { kind: "longText"; words: number })
  | (FieldBase & { kind: "select"; options: readonly Option[] })
  | (FieldBase & { kind: "radio"; options: readonly Option[] })
  | (FieldBase & { kind: "multi"; options: readonly Option[]; min?: number; max?: number })
  | (FieldBase & { kind: "number"; min: number; max: number; unit?: string })
  | (FieldBase & { kind: "country" })
  | (FieldBase & { kind: "cohort" })
  | (FieldBase & { kind: "consent"; statement: string; link?: { href: string; label: string } })
  | (FieldBase & { kind: "cofounders"; max: number });

export type FieldKind = Field["kind"];

export type Step = {
  id: string;
  title: string;
  intro?: string;
  fields: readonly Field[];
};

/** Columns copied out of the answers for the admin list, filters and export. */
export type Promoted = {
  applicant_name: string | null;
  organisation_name: string | null;
  phone: string | null;
  cohort_id: string | null;
  consented: boolean;
};

export type FormDefinition = {
  type: ApplicationType;
  title: string;
  /** "About 25 minutes" */
  minutes: number;
  steps: readonly Step[];
  promote: (answers: Answers) => Promoted;
};

/** Runtime options the schema depends on. */
export type FormContext = { cohorts: readonly Option[]; countries: readonly Option[] };

export type StepValues = Record<string, unknown>;
export type Answers = Record<string, StepValues | undefined>;

export type Cofounder = { name: string; email: string; linkedin: string; role: string };

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

export function emptyValue(field: Field): unknown {
  switch (field.kind) {
    case "multi":
    case "cofounders":
      return [];
    case "consent":
      return false;
    default:
      return "";
  }
}

export function stepDefaults(step: Step, saved: StepValues | undefined): StepValues {
  const values: StepValues = {};
  for (const field of step.fields) {
    values[field.name] = saved?.[field.name] ?? emptyValue(field);
  }
  return values;
}

export function formDefaults(form: FormDefinition, answers: Answers): Answers {
  return Object.fromEntries(
    form.steps.map((step) => [step.id, stepDefaults(step, answers[step.id])]),
  );
}

export function isVisible(field: Field, values: StepValues | undefined, ctx: FormContext): boolean {
  if (field.cohorts === "open" && ctx.cohorts.length === 0) return false;
  if (field.cohorts === "none" && ctx.cohorts.length > 0) return false;
  if (!field.showWhen) return true;
  const other = values?.[field.showWhen.field];
  return typeof other === "string" && field.showWhen.is.includes(other);
}

export function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "boolean") return value === false;
  return false;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === "" ? 0 : trimmed.split(/\s+/u).length;
}

/** Accepts "linkedin.com/in/x" as well as full URLs. */
export function withScheme(url: string): string {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(withScheme(value));
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const REQUIRED = "Please answer this question.";
const TEXT_MAX = 300;
const LONG_MAX = 10_000;

function strictValue(field: Field, ctx: FormContext): z.ZodType {
  switch (field.kind) {
    case "text":
      return z
        .string()
        .trim()
        .min(1, REQUIRED)
        .max(
          field.maxLength ?? TEXT_MAX,
          `Keep this to ${field.maxLength ?? TEXT_MAX} characters.`,
        );
    case "email":
      return z.string().trim().pipe(z.email("Enter an email address like name@example.com."));
    case "tel":
      return z
        .string()
        .trim()
        .regex(
          /^\+?[0-9][0-9 ()-]{6,19}$/,
          "Enter a phone number, with the country code if outside India.",
        );
    case "url":
      return z
        .string()
        .trim()
        .min(1, REQUIRED)
        .refine(isHttpUrl, "Enter a web address, like linkedin.com/in/your-name.");
    case "longText":
      return z.string().trim().min(1, REQUIRED).max(LONG_MAX, "This answer is too long to save.");
    case "select":
    case "radio":
      return z.enum(field.options.map((o) => o.value) as [string, ...string[]], {
        error: "Choose one of the options.",
      });
    case "multi":
      return z
        .array(z.enum(field.options.map((o) => o.value) as [string, ...string[]]))
        .min(
          field.min ?? 1,
          field.min && field.min > 1 ? `Choose at least ${field.min}.` : "Choose at least one.",
        )
        .max(field.max ?? field.options.length, `Choose up to ${field.max}.`);
    case "number":
      return z
        .string()
        .trim()
        .regex(/^\d+$/, "Enter a whole number.")
        .refine((v) => Number(v) >= field.min && Number(v) <= field.max, {
          message: `Enter a number from ${field.min} to ${field.max}.`,
        });
    case "country":
      return z.enum(ctx.countries.map((c) => c.value) as [string, ...string[]], {
        error: "Choose a country.",
      });
    case "cohort":
      return ctx.cohorts.length
        ? z.enum(ctx.cohorts.map((c) => c.value) as [string, ...string[]], {
            error: "Choose a cohort.",
          })
        : z.string();
    case "consent":
      return z.literal(true, { error: "Please tick this box to continue." });
    case "cofounders":
      return z
        .array(
          z.object({
            name: z.string().trim().min(1, "Add their name.").max(200),
            email: z.string().trim().pipe(z.email("Enter their email address.")),
            linkedin: z.union([
              z.literal(""),
              z
                .string()
                .trim()
                .refine(isHttpUrl, "Enter a web address, like linkedin.com/in/name."),
            ]),
            role: z.string().trim().max(120),
          }),
        )
        .max(field.max, `Add up to ${field.max} co-founders.`)
        .refine(
          (list) => new Set(list.map((c) => c.email.trim().toLowerCase())).size === list.length,
          "Each co-founder needs a different email address.",
        );
  }
}

function draftValue(field: Field): z.ZodType {
  switch (field.kind) {
    case "multi":
      return z.array(z.string().max(100)).max(40);
    case "consent":
      return z.boolean();
    case "longText":
      return z.string().max(LONG_MAX);
    case "cofounders":
      return z
        .array(
          z.object({
            name: z.string().max(300).default(""),
            email: z.string().max(400).default(""),
            linkedin: z.string().max(600).default(""),
            role: z.string().max(200).default(""),
          }),
        )
        .max(field.max);
    default:
      return z.string().max(TEXT_MAX * 2);
  }
}

/** Lenient schema for autosave: right shapes and sizes, nothing required, unknown keys dropped. */
export function draftStepSchema(step: Step): z.ZodType<StepValues> {
  return z.object(Object.fromEntries(step.fields.map((f) => [f.name, draftValue(f).optional()])));
}

/** Strict schema for one step: required answers and formats, for visible fields only. */
export function strictStepSchema(step: Step, ctx: FormContext): z.ZodType<StepValues> {
  const shape = Object.fromEntries(step.fields.map((f) => [f.name, z.unknown()]));
  return z.object(shape).superRefine((values, issues) => {
    for (const field of step.fields) {
      if (!isVisible(field, values, ctx)) continue;
      const value = values[field.name];
      if (field.optional && isEmpty(value)) continue;
      if (field.kind !== "consent" && isEmpty(value) && field.kind !== "cofounders") {
        issues.addIssue({ code: "custom", path: [field.name], message: REQUIRED });
        continue;
      }
      const result = strictValue(field, ctx).safeParse(value ?? emptyValue(field));
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.addIssue({
            code: "custom",
            path: [field.name, ...issue.path],
            message: issue.message,
          });
        }
      }
    }
  });
}

/** Strict schema for the whole application, keyed by step id. */
export function strictFormSchema(
  form: FormDefinition,
  ctx: FormContext,
): z.ZodType<Answers, Answers> {
  const schema = z.object(
    Object.fromEntries(
      form.steps.map((step) => [
        step.id,
        z.preprocess((v) => v ?? {}, strictStepSchema(step, ctx)),
      ]),
    ),
  );
  return schema as unknown as z.ZodType<Answers, Answers>;
}

export type Issue = { step: string; path: string; message: string };

/** Validates a whole application; returns the issues by step and field path. */
export function validateApplication(
  form: FormDefinition,
  answers: Answers,
  ctx: FormContext,
): Issue[] {
  const result = strictFormSchema(form, ctx).safeParse(answers);
  if (result.success) return [];
  return result.error.issues.map((issue) => {
    const [step, ...rest] = issue.path.map(String);
    return { step: step ?? "", path: rest.join("."), message: issue.message };
  });
}

// ---------------------------------------------------------------------------
// Display (review screen, admin view, CSV)
// ---------------------------------------------------------------------------

function optionLabel(options: readonly Option[], value: unknown): string {
  return options.find((o) => o.value === value)?.label ?? String(value);
}

/** A human-readable answer, or null when empty. */
export function displayValue(field: Field, value: unknown, ctx: FormContext): string | null {
  if (isEmpty(value) && field.kind !== "consent") return null;
  switch (field.kind) {
    case "select":
    case "radio":
      return optionLabel(field.options, value);
    case "multi":
      return (value as string[]).map((v) => optionLabel(field.options, v)).join(", ");
    case "country":
      return optionLabel(ctx.countries, value);
    case "cohort":
      return optionLabel(ctx.cohorts, value);
    case "consent":
      return value === true ? "Agreed" : "Not agreed";
    case "number":
      return field.unit ? `${String(value)} ${field.unit}` : String(value);
    case "cofounders":
      return (value as Cofounder[])
        .map((c) => [c.name, c.email, c.role, c.linkedin].filter(Boolean).join(", "))
        .join("; ");
    default:
      return String(value);
  }
}

export function findStep(form: FormDefinition, id: string): Step | undefined {
  return form.steps.find((s) => s.id === id);
}

export function stringAt(answers: Answers, step: string, field: string): string | null {
  const value = answers[step]?.[field];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
