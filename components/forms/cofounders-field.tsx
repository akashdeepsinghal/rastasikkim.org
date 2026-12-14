"use client";

import { AnimatePresence, m } from "motion/react";
import { useFieldArray, useFormContext } from "react-hook-form";

import { ErrorText, useFieldError } from "@/components/forms/field-parts";
import { duration, ease } from "@/components/motion/tokens";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Cofounder, Field } from "@/lib/forms/engine";

type CofoundersFieldDef = Extract<Field, { kind: "cofounders" }>;

const empty: Cofounder = { name: "", email: "", linkedin: "", role: "" };

const inputs: { key: keyof Cofounder; label: string; type: string; optional?: boolean }[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "email", label: "Email", type: "email" },
  { key: "role", label: "Role", type: "text", optional: true },
  { key: "linkedin", label: "LinkedIn", type: "url", optional: true },
];

function CofounderInput({
  path,
  id,
  label,
  type,
  optional,
}: {
  path: string;
  id: string;
  label: string;
  type: string;
  optional?: boolean;
}) {
  const { register } = useFormContext();
  const error = useFieldError(path);
  const errorId = `${id}-error`;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-small font-medium">
        {label}
        {optional ? <span className="ml-2 font-normal text-ink-soft">Optional</span> : null}
      </label>
      <Input
        id={id}
        type={type}
        inputMode={type === "email" ? "email" : type === "url" ? "url" : undefined}
        autoCapitalize={type === "text" ? undefined : "none"}
        {...register(path)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      <ErrorText id={errorId} message={error} />
    </div>
  );
}

/** Up to four co-founders, added by the lead founder. Each gets a short profile request later. */
export function CofoundersField({ stepId, field }: { stepId: string; field: CofoundersFieldDef }) {
  const name = `${stepId}.${field.name}`;
  const { fields, append, remove } = useFieldArray({ name });
  const listError = useFieldError(name);

  return (
    <fieldset className="relative space-y-4">
      <legend className="font-medium">
        {field.label}
        {field.optional ? (
          <span className="ml-2 text-small font-normal text-ink-soft">Optional</span>
        ) : null}
      </legend>
      {field.help ? <p className="text-small text-ink-soft">{field.help}</p> : null}
      {/* A new co-founder card eases in; a removed one fades while the rest close up. */}
      <AnimatePresence initial={false} mode="popLayout">
        {fields.map((item, index) => (
          <m.fieldset
            key={item.id}
            className="space-y-4 rounded-lg border border-line bg-paper p-4"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: duration.base, ease } }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: duration.quick } }}
          >
            <legend className="px-1 text-small font-semibold">Co-founder {index + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {inputs.map((input) => (
                <CofounderInput
                  key={input.key}
                  path={`${name}.${index}.${input.key}`}
                  id={`${stepId}-cofounder-${index}-${input.key}`}
                  label={input.label}
                  type={input.type}
                  optional={input.optional}
                />
              ))}
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}>
              Remove co-founder {index + 1}
            </Button>
          </m.fieldset>
        ))}
      </AnimatePresence>
      {fields.length < field.max ? (
        <Button type="button" variant="outline" size="sm" onClick={() => append({ ...empty })}>
          Add a co-founder
        </Button>
      ) : (
        <p className="text-small text-ink-soft">
          You have added the most co-founders this form takes.
        </p>
      )}
      <ErrorText id={`${stepId}-cofounders-error`} message={listError} />
    </fieldset>
  );
}
