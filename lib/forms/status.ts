import type { ApplicationType } from "@/lib/forms/engine";

export type ApplicationStatus =
  | "draft"
  | "submitted"
  | "in_review"
  | "call_scheduled"
  | "accepted"
  | "waitlisted"
  | "declined"
  | "withdrawn";

/**
 * What applicants see. The decision itself is sent by email, so the status page
 * says only that a decision has been made.
 */
export const publicStatus: Record<ApplicationStatus, string> = {
  draft: "Draft, not sent",
  submitted: "Received",
  in_review: "In review",
  call_scheduled: "Call scheduled",
  accepted: "Decision made",
  waitlisted: "Decision made",
  declined: "Decision made",
  withdrawn: "Withdrawn",
};

export const applicationTitles: Record<ApplicationType, string> = {
  local: "RASTA application",
  residency: "Residency application (closed to new applicants)",
  host: "Homestay owner interest form",
};

/** Applicants edit only drafts: answers lock once an application is sent (CLAUDE.md). */
export function isEditable(status: ApplicationStatus): boolean {
  return status === "draft";
}
