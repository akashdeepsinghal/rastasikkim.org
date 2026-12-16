import type { ApplicationType } from "@/lib/forms/engine";

/**
 * The site's analytics events and their parameters. Every event pushed anywhere goes
 * through this list, so names stay consistent across pages and tags.
 *
 * Rule: no personal data. Never put answers, names, emails, phone numbers or
 * application ids in a parameter; only what kind of thing happened, and where.
 *
 * Page views, scrolls, outbound links and file downloads are not here: GA4's
 * enhanced measurement (and GTM's History Change trigger for client-side
 * navigation) record them without code.
 */
export type AnalyticsEvents = {
  /** A call-to-action link was clicked. `location` is the section it sits in. */
  cta_click: { cta: string; location: string; destination: string };
  /** The first answer was saved, which starts an application. */
  application_start: { form_type: ApplicationType };
  /** "Next" passed validation on a step. */
  application_step_complete: { form_type: ApplicationType; step_id: string; step_number: number };
  /** The application was sent (fires once, on the confirmation page). */
  application_submit: { form_type: ApplicationType };
  /** A sign-in link was emailed, or Google sign-in was chosen. */
  sign_in_request: { method: "email" | "google" };
  /** An email address or phone number was clicked. */
  contact_click: { method: "email" | "phone" };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

type Param = string | number | boolean;
export type EventParams = Record<string, Param>;
