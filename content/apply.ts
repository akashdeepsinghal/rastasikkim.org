import { c, fact } from "@/content/copy";
import type { PageCopy } from "@/content/pages";
import type { Door } from "@/content/site";

// The application pages (plan section G). The Sikkim founders' form is the main
// one and lives at /apply; residency applications are opening soon.

export const applyForms = {
  local: {
    path: "/apply",
    title: "Apply as a founder from Sikkim",
    description:
      "The RASTA application for founders of startups and businesses in Gangtok district.",
    heading: "Apply as a founder from Sikkim",
    intro:
      "This application takes about 10 minutes, works on a phone, and asks about you, your business, where you need help and what you can commit.",
  },
  residency: {
    path: "/apply/residency",
    title: "Apply for the residency",
    description: "Applications for the RASTA founders' residency in Rey, Sikkim, are opening soon.",
    heading: "Apply for the residency",
    intro: "Applications for the founders' residency in Rey are opening soon.",
  },
} satisfies Record<Door, PageCopy>;

/** What /apply shows someone new once applications close (team request, 29 Dec 2026). */
export const applicationsClosedPage = {
  heading: "Applications closed",
  intro: c`Applications for the ${fact("sikkimCohortDates")} programme closed on ${fact("applicationDeadline")}.`,
  timelineHeading: "Timeline",
  opened: "Applications opened",
  closed: "Applications closed",
  reviewing: "Reviewing applications",
  missed: {
    heading: "Missed the deadline?",
    text: "If you think your startup is special, email us at",
  },
};

export const applyStatusPage = {
  path: "/apply/status",
  title: "Application status",
  description: "See the status of your RASTA applications.",
  heading: "Your applications",
  intro: "This page shows the status of every application you have started or sent.",
} satisfies PageCopy;

/** Shown on /apply/residency until the residency form opens (team request, 14 Dec 2026). */
export const residencyOpeningSoon = {
  status: "Opening soon",
  heading: "Applications are not open yet",
  text: "We are getting the residency in Rey ready for its first founders. The application form will be on this page when applications open.",
  more: { label: "Read about the residency", href: "/residency" },
} as const;
