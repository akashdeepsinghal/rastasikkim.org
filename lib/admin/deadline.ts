import { factText } from "@/content/facts";
import { parseDateSpan } from "@/lib/format";

/**
 * When applications close: the end of the deadline day in India (content/facts.ts,
 * applicationDeadline). Null if the date is not confirmed.
 */
export function applicationsCloseAt(deadline = factText("applicationDeadline")): Date | null {
  const span = parseDateSpan(deadline);
  return span ? new Date(`${span.end}T23:59:59.999+05:30`) : null;
}

/** Reminders stop once applications close. */
export function applicationsClosed(now = new Date(), closeAt = applicationsCloseAt()): boolean {
  return closeAt !== null && now.getTime() > closeAt.getTime();
}
