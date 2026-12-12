import type { PageCopy } from "@/content/pages";
import type { Door } from "@/content/site";

// The application pages (plan section G). The Sikkim founders' form is the main
// one and lives at /apply; the residency form is closed for now.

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
    description: "The RASTA application for the founders' residency in Rey, Sikkim.",
    heading: "Apply for the residency",
    intro:
      "This application takes about 25 minutes over seven short steps, and every answer saves as you go.",
  },
} satisfies Record<Door, PageCopy>;

export const applyStatusPage = {
  path: "/apply/status",
  title: "Application status",
  description: "See the status of your RASTA applications.",
  heading: "Your applications",
  intro: "This page shows the status of every application you have started or sent.",
} satisfies PageCopy;

export const formComingNote = "[TBC: application form, built in a later step]";
