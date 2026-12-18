/*
 * The application page's sections and fields, built from the form config
 * (lib/forms/<type>.ts), so every field appears with the label the founder saw,
 * blank ones included. Pure: tested with the sample data.
 */
import { longAnswer, safeLink, whatsappNumber } from "@/lib/admin/display";
import { formatIndiaDateTime } from "@/lib/format";
import {
  displayValue,
  isVisible,
  type Answers,
  type ApplicationType,
  type Cofounder,
  type Field,
  type FormContext,
} from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";

export type FieldView =
  | { name: string; kind: "text"; label: string; value: string | null; warn?: boolean }
  | { name: string; kind: "email"; label: string; value: string | null }
  | { name: string; kind: "phone"; label: string; value: string | null; whatsapp: string | null }
  | {
      name: string;
      kind: "link";
      label: string;
      value: string | null;
      href: string | null;
      text: string | null;
    }
  | {
      name: string;
      kind: "long";
      label: string;
      value: string | null;
      words: number;
      preview: string | null;
    }
  | { name: string; kind: "tags"; label: string; values: string[] }
  | { name: string; kind: "people"; label: string; people: string[] };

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

function fieldView(
  field: Field,
  value: unknown,
  ctx: FormContext,
  consentedAt: string | null,
): FieldView {
  const { name, label } = field;
  const text = asText(value);
  switch (field.kind) {
    case "email":
      return { name, kind: "email", label, value: text };
    case "tel":
      return {
        name,
        kind: "phone",
        label,
        value: text,
        whatsapp: text ? whatsappNumber(text) : null,
      };
    case "url": {
      const link = text ? safeLink(text) : null;
      return {
        name,
        kind: "link",
        label,
        value: text,
        href: link?.href ?? null,
        // LinkedIn reads as "View profile"; other links show a short address.
        text: link ? (/linkedin/i.test(name) ? "View profile" : link.text) : null,
      };
    }
    case "longText": {
      const { words, preview } = text ? longAnswer(text) : { words: 0, preview: null };
      return { name, kind: "long", label, value: text, words, preview };
    }
    case "multi":
      return {
        name,
        kind: "tags",
        label,
        // In form order, whatever order they were ticked in.
        values: Array.isArray(value)
          ? field.options.filter((o) => (value as unknown[]).includes(o.value)).map((o) => o.label)
          : [],
      };
    case "cofounders":
      return {
        name,
        kind: "people",
        label,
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
        name,
        kind: "text",
        label,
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
        name,
        kind: "text",
        label,
        value: shown,
        warn: COMMITMENT_FIELDS.has(name) && value !== "yes",
      };
    }
  }
}

/**
 * Every section and field of an application, in form order. Conditional fields the
 * founder never saw are left out; private fields (such as accessibility needs) only
 * for leads.
 */
export function applicationSections(
  type: ApplicationType,
  answers: Answers,
  { ctx, consentedAt, isLead }: { ctx: FormContext; consentedAt: string | null; isLead: boolean },
): SectionView[] {
  return getForm(type).steps.map((step) => {
    const values = answers[step.id];
    return {
      id: step.id,
      title: type === "local" ? (localSectionTitles[step.id] ?? step.title) : step.title,
      fields: step.fields
        .filter((field) => isVisible(field, values, ctx))
        .filter((field) => !field.private || isLead)
        .map((field) => fieldView(field, values?.[field.name], ctx, consentedAt)),
    };
  });
}
