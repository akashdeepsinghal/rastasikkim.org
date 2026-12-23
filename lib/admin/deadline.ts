import { factText } from "@/content/facts";
import { reminderWording } from "@/lib/email/templates/application-reminder";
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

/** Why leads cannot send reminders now, or null when they can. */
export function remindersOff(): string | null {
  if (!reminderWording.approved) {
    return "Reminder emails are off until the team approves their wording.";
  }
  return applicationsClosed() ? "Applications have closed, so reminders are off." : null;
}

/**
 * When results may be released: the start of the results day in India
 * (content/facts.ts, resultsDate). Null if the date is not confirmed.
 */
export function resultsOpenAt(date = factText("resultsDate")): Date | null {
  const span = parseDateSpan(date);
  return span ? new Date(`${span.start}T00:00:00.000+05:30`) : null;
}

/**
 * Release stays locked until the results date, and while that date is not confirmed.
 * Outside production, tests may open it early with ALLOW_EARLY_RESULTS=true (emails
 * then go to the local mail catcher).
 */
export function resultsOpen(now = new Date(), openAt = resultsOpenAt()): boolean {
  if (process.env.ALLOW_EARLY_RESULTS === "true" && process.env.VERCEL_ENV !== "production") {
    return true;
  }
  return openAt !== null && now.getTime() >= openAt.getTime();
}
