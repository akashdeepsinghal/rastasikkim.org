import type { ApplicationType, FormContext, FormDefinition, Option } from "@/lib/forms/engine";
import { localForm } from "@/lib/forms/local";
import { countryOptions } from "@/lib/forms/options";
import { residencyForm } from "@/lib/forms/residency";

/**
 * Every form an application row may have been made with. The residency form is
 * closed to new applicants (12 Dec 2026) but stays here so earlier answers can
 * still be read and validated.
 */
export const forms: Partial<Record<ApplicationType, FormDefinition>> = {
  local: localForm,
  residency: residencyForm,
};

/** Forms that take new applications and have a page under /apply. */
export const openForms: readonly ApplicationType[] = ["local"];

export function isOpenForm(type: ApplicationType): boolean {
  return openForms.includes(type);
}

/** Where each form lives. The Sikkim founders' form is the main one, so it sits at /apply. */
export function formPath(type: ApplicationType): string {
  return type === "local" ? "/apply" : `/apply/${type}`;
}

export function getForm(type: ApplicationType): FormDefinition {
  const form = forms[type];
  if (!form) throw new Error(`No form is defined for ${type}.`);
  return form;
}

export function formContext(cohorts: readonly Option[] = []): FormContext {
  return { cohorts, countries: countryOptions };
}

/** Cohorts belong to a programme; host interest has none. */
export function cohortProgramme(type: ApplicationType): "local" | "residency" | null {
  return type === "host" ? null : type;
}
