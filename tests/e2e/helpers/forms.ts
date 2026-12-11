import { expect, type Locator, type Page } from "@playwright/test";

import type { Cofounder, FormDefinition, Step } from "../../../lib/forms/engine";

export type StepAnswers = Record<string, string | string[] | boolean | Cofounder[]>;

const exact = { exact: true } as const;

function optionLabel(step: Step, fieldName: string, value: string): string {
  const field = step.fields.find((f) => f.name === fieldName);
  if (field && "options" in field)
    return field.options.find((o) => o.value === value)?.label ?? value;
  return value;
}

/** Fills one step from the form definition, so tests use the real labels. */
export async function fillStep(page: Page, step: Step, answers: StepAnswers): Promise<void> {
  for (const field of step.fields) {
    const value = answers[field.name];
    if (value === undefined) continue;
    switch (field.kind) {
      case "radio": {
        const group = page.getByRole("radiogroup", { name: field.label });
        await group
          .getByRole("radio", { name: optionLabel(step, field.name, value as string), ...exact })
          .check();
        break;
      }
      case "multi": {
        const group = page.getByRole("group", { name: field.label });
        for (const v of value as string[]) {
          await group
            .getByRole("checkbox", { name: optionLabel(step, field.name, v), ...exact })
            .check();
        }
        break;
      }
      case "consent":
        if (value === true) await page.getByRole("checkbox", { name: field.statement }).check();
        break;
      case "select":
      case "country":
        await page.getByLabel(field.label, exact).selectOption(value as string);
        break;
      case "cohort":
        await page.getByLabel(field.label, exact).selectOption({ label: value as string });
        break;
      case "cofounders": {
        for (const [i, c] of (value as Cofounder[]).entries()) {
          await page.getByRole("button", { name: "Add a co-founder" }).click();
          const group: Locator = page.getByRole("group", { name: `Co-founder ${i + 1}` });
          await group.getByLabel("Name", exact).fill(c.name);
          await group.getByLabel("Email", exact).fill(c.email);
          if (c.role) await group.getByLabel(/^Role/).fill(c.role);
          if (c.linkedin) await group.getByLabel(/^LinkedIn/).fill(c.linkedin);
        }
        break;
      }
      default:
        await page
          .getByLabel(new RegExp(`^${escapeRegExp(field.label)}(\\s?Optional)?$`))
          .fill(value as string);
    }
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function expectSaved(page: Page): Promise<void> {
  await expect(page.locator('[data-save-status="saved"]')).toBeVisible({ timeout: 10_000 });
}

export async function expectStep(page: Page, title: string): Promise<void> {
  await expect(page.getByRole("heading", { level: 2, name: title, ...exact })).toBeVisible();
}

/** Fills every step and moves through them with Next, ending on the review screen. */
export async function fillWholeForm(
  page: Page,
  form: FormDefinition,
  answers: Record<string, StepAnswers>,
): Promise<void> {
  for (const step of form.steps) {
    await expectStep(page, step.title);
    await fillStep(page, step, answers[step.id] ?? {});
    // Errors left from an earlier visit clear as fields are filled, which moves the
    // layout; wait for it to settle so the click lands on Next.
    await expect(page.locator('main [aria-invalid="true"]')).toHaveCount(0);
    await page.getByRole("button", { name: "Next", ...exact }).click();
  }
  await expectStep(page, "Review and send");
}
