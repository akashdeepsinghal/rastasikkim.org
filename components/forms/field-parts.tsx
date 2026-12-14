"use client";

import { AnimatePresence, m } from "motion/react";
import { get, useFormState, type FieldError } from "react-hook-form";

import { duration, ease } from "@/components/motion/tokens";

/** The error message for a field path, including errors on a whole list. */
export function useFieldError(path: string): string | undefined {
  const { errors } = useFormState({ name: path });
  const error = get(errors, path) as FieldError | undefined;
  return error?.message ?? (error?.root as FieldError | undefined)?.message;
}

/** Slides in gently when a field needs attention, and fades out once it is fixed. */
export function ErrorText({ id, message }: { id: string; message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message ? (
        <m.p
          key="error"
          id={id}
          className="text-small font-medium text-wine"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0, transition: { duration: duration.base, ease } }}
          exit={{ opacity: 0, transition: { duration: duration.quick } }}
        >
          {message}
        </m.p>
      ) : null}
    </AnimatePresence>
  );
}
