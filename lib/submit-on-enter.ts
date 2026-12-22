import type { KeyboardEvent } from "react";

/**
 * Enter in a field normally submits its form. Some browser extensions cancel
 * Enter in text fields first, so the form never sends. When that has happened,
 * submit the form ourselves; otherwise leave Enter to the browser, so the form
 * is never sent twice.
 */
export function submitOnEnter(event: KeyboardEvent<HTMLInputElement>): void {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  if (!event.defaultPrevented) return;
  event.currentTarget.form?.requestSubmit();
}
