import { Button } from "@/components/ui/button";
import {
  displayValue,
  isVisible,
  type Answers,
  type FormContext,
  type FormDefinition,
} from "@/lib/forms/engine";

/**
 * Every answer, step by step. With `onEdit` (the review step of a draft) each step
 * has a way back to change it; without it (a sent application) it is read-only.
 */
export function Review({
  form,
  ctx,
  answers,
  onEdit,
}: {
  form: FormDefinition;
  ctx: FormContext;
  answers: Answers;
  onEdit?: (stepId: string) => void;
}) {
  return (
    <div className="space-y-10">
      {onEdit ? (
        <p className="text-ink-soft">
          Check your answers. You can change any step before you send. Once sent, answers
          can&rsquo;t be changed.
        </p>
      ) : null}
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
              {onEdit ? (
                <Button type="button" variant="link" size="sm" onClick={() => onEdit(step.id)}>
                  Change<span className="sr-only"> {step.title}</span>
                </Button>
              ) : null}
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
