"use client";

import { get, useFormState, type FieldError } from "react-hook-form";

/** The error message for a field path, including errors on a whole list. */
export function useFieldError(path: string): string | undefined {
  const { errors } = useFormState({ name: path });
  const error = get(errors, path) as FieldError | undefined;
  return error?.message ?? (error?.root as FieldError | undefined)?.message;
}

export function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-small font-medium text-wine">
      {message}
    </p>
  );
}
