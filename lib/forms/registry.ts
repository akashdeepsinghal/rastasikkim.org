import type { ApplicationType, FormContext, FormDefinition, Option } from "@/lib/forms/engine";
import { countryOptions } from "@/lib/forms/options";
import { residencyForm } from "@/lib/forms/residency";

export const forms: Partial<Record<ApplicationType, FormDefinition>> = {
  residency: residencyForm,
};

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
