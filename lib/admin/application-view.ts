/*
 * The application page's sections and fields, built from the form config
 * (lib/forms/<type>.ts), so every field appears with the label the founder saw,
 * blank ones included. Pure: tested with the sample data.
 */
import { fieldKey, isEditable, normaliseAnswer, sameAnswer } from "@/lib/admin/answer-edits";
import { longAnswer, safeLink, whatsappNumber } from "@/lib/admin/display";
import { formatIndiaDateTime } from "@/lib/format";
import {
  displayValue,
  isVisible,
  type Answers,
  type ApplicationType,
  type Cofounder,
  type Field,
  type FieldKind,
  type FormContext,
  type Option,
} from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";

/** What a lead needs to change a field in place. Leads only; null otherwise. */
export type EditSpec = {
  kind: FieldKind;
  /** The answer as stored, to start the editor from. */
  value: unknown;
  optional: boolean;
  placeholder?: string;
  options?: readonly Option[];
  words?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  unit?: string;
};

/** A field a lead has changed since it was sent. */
export type EditMark = {
  /** The founder's answer, as sent (null: left blank). */
  sentAs: string | null;
  by: string;
  at: string;
};

type FieldCommon = {
  name: string;
  /** The form step it belongs to (the section id). */
  step: string;
  label: string;
  edit: EditSpec | null;
  edited: EditMark | null;
};

export type FieldView = FieldCommon &
  (
    | { kind: "text"; value: string | null; warn?: boolean }
    | { kind: "email"; value: string | null }
    | { kind: "phone"; value: string | null; whatsapp: string | null }
    | { kind: "link"; value: string | null; href: string | null; text: string | null }
    | { kind: "long"; value: string | null; words: number; preview: string | null }
    | { kind: "tags"; values: string[] }
    | { kind: "people"; people: string[] }
  );

/** One change a lead made, oldest first (names and times already formatted). */
export type AnswerEditRow = {
  step: string;
  field: string;
  before: unknown;
  by: string;
  at: string;
};

export type SectionView = { id: string; title: string; fields: FieldView[] };

/** The admin's names for the local form's steps (the form speaks to the founder). */
const localSectionTitles: Record<string, string> = {
  you: "About the founder",
  business: "About the business",
  help: "What they need help with",
  commitment: "Commitment",
};

/** Answers where anything other than Yes is worth a look. */
const COMMITMENT_FIELDS = new Set(["hours", "sessions"]);

function asText(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** A field's display part: what fieldView adds to FieldCommon. */
type DisplayView = DistributiveOmit<FieldView, keyof FieldCommon>;

function display(
  field: Field,
  value: unknown,
  ctx: FormContext,
  consentedAt: string | null,
): DisplayView {
  const text = asText(value);
  switch (field.kind) {
    case "email":
      return { kind: "email", value: text };
    case "tel":
      return {
        kind: "phone",
        value: text,
        whatsapp: text ? whatsappNumber(text) : null,
      };
    case "url": {
      const link = text ? safeLink(text) : null;
      return {
        kind: "link",
        value: text,
        href: link?.href ?? null,
        // LinkedIn reads as "View profile"; other links show a short address.
        text: link ? (/linkedin/i.test(field.name) ? "View profile" : link.text) : null,
      };
    }
    case "longText": {
      const { words, preview } = text ? longAnswer(text) : { words: 0, preview: null };
      return { kind: "long", value: text, words, preview };
    }
    case "multi":
      return {
        kind: "tags",
        // In form order, whatever order they were ticked in.
        values: Array.isArray(value)
          ? field.options.filter((o) => (value as unknown[]).includes(o.value)).map((o) => o.label)
          : [],
      };
    case "cofounders":
      return {
        kind: "people",
        people: Array.isArray(value)
          ? (value as Cofounder[]).map((c) =>
              [c.name, c.role, c.email, c.linkedin]
                .map((p) => p?.trim())
                .filter(Boolean)
                .join(", "),
            )
          : [],
      };
    case "consent":
      return {
        kind: "text",
        value:
          value === true
            ? consentedAt
              ? `Yes, ${formatIndiaDateTime(consentedAt)}`
              : "Yes"
            : "No",
      };
    default: {
      const shown = displayValue(field, value, ctx);
      return {
        kind: "text",
        value: shown,
        warn: COMMITMENT_FIELDS.has(field.name) && value !== "yes",
      };
    }
  }
}

function editSpec(field: Field, value: unknown, ctx: FormContext): EditSpec {
  const spec: EditSpec = {
    kind: field.kind,
    value: value ?? null,
    optional: field.optional === true,
  };
  switch (field.kind) {
    case "text":
      return { ...spec, maxLength: field.maxLength };
    case "url":
      return { ...spec, placeholder: field.placeholder };
    case "longText":
      return { ...spec, words: field.words };
    case "select":
    case "radio":
    case "multi":
      return { ...spec, options: field.options };
    case "number":
      return { ...spec, min: field.min, max: field.max, unit: field.unit };
    case "country":
      return { ...spec, options: ctx.countries };
    case "cohort":
      return { ...spec, options: ctx.cohorts };
    default:
      return spec;
  }
}

/**
 * Marks a field a lead has changed, unless it has been changed back. The earliest
 * edit holds the answer as sent; the latest says who changed it last.
 */
function editMark(
  field: Field,
  current: unknown,
  edits: readonly AnswerEditRow[],
  ctx: FormContext,
): EditMark | null {
  const first = edits[0];
  const last = edits[edits.length - 1];
  if (!first || !last || sameAnswer(field, first.before, current)) return null;
  // Shown as the page shows answers: trimmed, ticked options in form order.
  const sentAs = displayValue(field, normaliseAnswer(field, first.before), ctx);
  return { sentAs, by: last.by, at: last.at };
}

/**
 * Every section and field of an application, in form order. Conditional fields the
 * founder never saw are left out; private fields (such as accessibility needs) only
 * for leads.
 */
export function applicationSections(
  type: ApplicationType,
  answers: Answers,
  {
    ctx,
    consentedAt,
    isLead,
    canEdit = isLead,
    edits = [],
  }: {
    ctx: FormContext;
    consentedAt: string | null;
    isLead: boolean;
    /** Leads edit sent answers; a draft is still the founder's to change. */
    canEdit?: boolean;
    /** Changes leads made after sending, oldest first. */
    edits?: readonly AnswerEditRow[];
  },
): SectionView[] {
  const editsOf = new Map<string, AnswerEditRow[]>();
  for (const e of edits) {
    const key = fieldKey(e.step, e.field);
    editsOf.set(key, [...(editsOf.get(key) ?? []), e]);
  }
  return getForm(type).steps.map((step) => {
    const values = answers[step.id];
    return {
      id: step.id,
      title: type === "local" ? (localSectionTitles[step.id] ?? step.title) : step.title,
      fields: step.fields
        .filter((field) => isVisible(field, values, ctx))
        .filter((field) => !field.private || isLead)
        .map((field): FieldView => {
          const value = values?.[field.name];
          return {
            ...display(field, value, ctx, consentedAt),
            name: field.name,
            step: step.id,
            label: field.label,
            edit: canEdit && isEditable(field) ? editSpec(field, value, ctx) : null,
            edited: editMark(field, value, editsOf.get(fieldKey(step.id, field.name)) ?? [], ctx),
          };
        }),
    };
  });
}
