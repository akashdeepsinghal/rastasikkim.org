"use client";

import Link from "next/link";
import { ChevronDownIcon } from "lucide-react";
import { useId } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { CofoundersField } from "@/components/forms/cofounders-field";
import { ErrorText, useFieldError } from "@/components/forms/field-parts";
import { Checkbox } from "@/components/ui/checkbox";
import { fieldClasses, Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { countWords, type Field, type FormContext, type Option } from "@/lib/forms/engine";
import { cn } from "@/lib/utils";

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  const list = ids.filter(Boolean).join(" ");
  return list || undefined;
}

function OptionalTag({ optional }: { optional?: boolean }) {
  return optional ? (
    <span className="ml-2 text-small font-normal text-ink-soft">Optional</span>
  ) : null;
}

function WordGuide({ id, path, target }: { id: string; path: string; target: number }) {
  const value = useWatch({ name: path }) as string | undefined;
  const words = countWords(value ?? "");
  return (
    <p id={id} className="text-small text-ink-soft">
      {words === 1 ? "1 word" : `${words} words`} · about {target} is plenty
    </p>
  );
}

function CharCounter({ id, path, max }: { id: string; path: string; max: number }) {
  const value = useWatch({ name: path }) as string | undefined;
  const length = value?.length ?? 0;
  return (
    <p id={id} className="text-small text-ink-soft" aria-live={length >= max ? "polite" : "off"}>
      {length} of {max} characters
    </p>
  );
}

function NativeSelect({
  id,
  path,
  options,
  invalid,
  describedById,
}: {
  id: string;
  path: string;
  options: readonly Option[];
  invalid: boolean;
  describedById?: string;
}) {
  const { register } = useFormContext();
  return (
    <div className="relative">
      <select
        id={id}
        {...register(path)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedById}
        className={cn(fieldClasses, "h-12 appearance-none pr-10")}
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-ink-soft"
      />
    </div>
  );
}

/** Renders one field of a step, bound to react-hook-form at `${stepId}.${field.name}`. */
export function FormField({
  stepId,
  field,
  ctx,
  note,
}: {
  stepId: string;
  field: Field;
  ctx: FormContext;
  /** Extra line under the field, such as the note for international founders. */
  note?: React.ReactNode;
}) {
  const { register, control } = useFormContext();
  const path = `${stepId}.${field.name}`;
  const baseId = useId();
  const id = `${stepId}-${field.name}`;
  const helpId = `${baseId}-help`;
  const errorId = `${baseId}-error`;
  const guideId = `${baseId}-guide`;
  const error = useFieldError(path);
  const invalid = Boolean(error);
  const help = field.help ? (
    <p id={helpId} className="text-small text-ink-soft">
      {field.help}
    </p>
  ) : null;

  if (field.kind === "cofounders") {
    return <CofoundersField stepId={stepId} field={field} />;
  }

  if (field.kind === "radio" || field.kind === "multi") {
    const legendId = `${baseId}-legend`;
    return (
      <fieldset
        aria-describedby={describedBy(field.help && helpId, invalid && errorId)}
        className="space-y-3"
      >
        <legend id={legendId} className="font-medium">
          {field.label}
          <OptionalTag optional={field.optional} />
        </legend>
        {help}
        {field.kind === "radio" ? (
          <Controller
            name={path}
            control={control}
            render={({ field: rhf }) => (
              <RadioGroup
                name={rhf.name}
                value={(rhf.value as string) || ""}
                onValueChange={rhf.onChange}
                onBlur={rhf.onBlur}
                aria-labelledby={legendId}
                aria-invalid={invalid || undefined}
              >
                {field.options.map((o) => (
                  <label
                    key={o.value}
                    htmlFor={`${id}-${o.value}`}
                    className="flex min-h-11 cursor-pointer items-center gap-3"
                  >
                    <RadioGroupItem
                      id={`${id}-${o.value}`}
                      value={o.value}
                      aria-invalid={invalid || undefined}
                    />
                    {o.label}
                  </label>
                ))}
              </RadioGroup>
            )}
          />
        ) : (
          <Controller
            name={path}
            control={control}
            render={({ field: rhf }) => {
              const selected = (rhf.value as string[] | undefined) ?? [];
              return (
                <div className="grid gap-1 sm:grid-cols-2">
                  {field.options.map((o) => (
                    <label
                      key={o.value}
                      htmlFor={`${id}-${o.value}`}
                      className="flex min-h-11 cursor-pointer items-center gap-3"
                    >
                      <Checkbox
                        id={`${id}-${o.value}`}
                        checked={selected.includes(o.value)}
                        aria-invalid={invalid || undefined}
                        onBlur={rhf.onBlur}
                        onCheckedChange={(checked) =>
                          rhf.onChange(
                            checked
                              ? [...selected, o.value]
                              : selected.filter((v) => v !== o.value),
                          )
                        }
                      />
                      {o.label}
                    </label>
                  ))}
                </div>
              );
            }}
          />
        )}
        <ErrorText id={errorId} message={error} />
      </fieldset>
    );
  }

  if (field.kind === "consent") {
    return (
      <div className="space-y-2">
        <Controller
          name={path}
          control={control}
          render={({ field: rhf }) => (
            <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
              <Checkbox
                id={id}
                className="mt-1"
                checked={rhf.value === true}
                onCheckedChange={(checked) => rhf.onChange(checked === true)}
                onBlur={rhf.onBlur}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy(invalid && errorId)}
              />
              <span>{field.statement}</span>
            </label>
          )}
        />
        {field.link ? (
          <p className="pl-8 text-small">
            <Link
              href={field.link.href}
              target="_blank"
              className="text-teal underline underline-offset-4"
            >
              {field.link.label}
              <span className="sr-only"> (opens in a new tab)</span>
            </Link>
          </p>
        ) : null}
        <ErrorText id={errorId} message={error} />
      </div>
    );
  }

  const describedById = describedBy(
    field.help && helpId,
    (field.kind === "longText" || (field.kind === "text" && field.counter)) && guideId,
    invalid && errorId,
  );

  let control_: React.ReactNode;
  switch (field.kind) {
    case "longText":
      control_ = (
        <Textarea
          id={id}
          {...register(path)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedById}
          rows={field.words > 100 ? 7 : 5}
        />
      );
      break;
    case "select":
      control_ = (
        <NativeSelect
          id={id}
          path={path}
          options={field.options}
          invalid={invalid}
          describedById={describedById}
        />
      );
      break;
    case "country":
      control_ = (
        <NativeSelect
          id={id}
          path={path}
          options={ctx.countries}
          invalid={invalid}
          describedById={describedById}
        />
      );
      break;
    case "cohort":
      control_ = (
        <NativeSelect
          id={id}
          path={path}
          options={ctx.cohorts}
          invalid={invalid}
          describedById={describedById}
        />
      );
      break;
    default: {
      const inputProps = {
        email: { type: "email", inputMode: "email" as const, autoComplete: "email" },
        tel: { type: "tel", inputMode: "tel" as const, autoComplete: "tel" },
        url: {
          type: "url",
          inputMode: "url" as const,
          autoComplete: "url",
          placeholder: field.kind === "url" ? field.placeholder : undefined,
          autoCapitalize: "none",
          spellCheck: false,
        },
        number: {
          type: "text",
          inputMode: "numeric" as const,
          pattern: "[0-9]*",
          className: "max-w-40",
        },
        text: {
          type: "text",
          autoComplete: field.kind === "text" ? field.autoComplete : undefined,
          maxLength: field.kind === "text" ? field.maxLength : undefined,
        },
      }[field.kind];
      control_ = (
        <Input
          id={id}
          {...inputProps}
          {...register(path)}
          aria-invalid={invalid || undefined}
          aria-describedby={describedById}
        />
      );
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">
        {field.label}
        <OptionalTag optional={field.optional} />
      </label>
      {help}
      {control_}
      {field.kind === "longText" ? (
        <WordGuide id={guideId} path={path} target={field.words} />
      ) : null}
      {field.kind === "text" && field.counter && field.maxLength ? (
        <CharCounter id={guideId} path={path} max={field.maxLength} />
      ) : null}
      <ErrorText id={errorId} message={error} />
      {note}
    </div>
  );
}
