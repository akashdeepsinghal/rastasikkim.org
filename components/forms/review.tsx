"use client";

import { Button } from "@/components/ui/button";
import {
  displayValue,
  isVisible,
  type Answers,
  type FormContext,
  type FormDefinition,
} from "@/lib/forms/engine";

/** Every answer, step by step, with a way back to change each step. */
export function Review({
  form,
  ctx,
  answers,
  onEdit,
}: {
  form: FormDefinition;
  ctx: FormContext;
  answers: Answers;
  onEdit: (stepId: string) => void;
}) {
  return (
    <div className="space-y-10">
      <p className="text-ink-soft">Check your answers. You can change any step before you send.</p>
      {form.steps.map((step) => {
        const values = answers[step.id];
        return (
          <section
            key={step.id}
            aria-labelledby={`review-${step.id}`}
            className="border-t border-line pt-6"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 id={`review-${step.id}`} className="text-h4">
                {step.title}
              </h3>
              <Button type="button" variant="link" size="sm" onClick={() => onEdit(step.id)}>
                Change<span className="sr-only"> {step.title}</span>
              </Button>
            </div>
            <dl className="mt-4 space-y-4">
              {step.fields
                .filter((field) => isVisible(field, values, ctx))
                .map((field) => {
                  const shown = displayValue(field, values?.[field.name], ctx);
                  return (
                    <div key={field.name}>
                      <dt className="text-small text-ink-soft">{field.label}</dt>
                      <dd className="mt-1 break-words whitespace-pre-line">
                        {shown ?? <span className="text-ink-soft italic">Not answered</span>}
                      </dd>
                    </div>
                  );
                })}
            </dl>
          </section>
        );
      })}
    </div>
  );
}
