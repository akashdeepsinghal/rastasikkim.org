import { c, fact, type Copy } from "@/content/copy";
import type { PageCopy } from "@/content/pages";
import type { Door } from "@/content/site";

// The application entry points (plan section G). The forms themselves arrive in steps 8 and 9.

export type ApplyChoice = {
  door: Door;
  label: string;
  who: Copy;
  time: string;
  href: string;
};

export const applyChoices: readonly ApplyChoice[] = [
  {
    door: "local",
    label: "Founders from Sikkim",
    who: c`You run a startup, business or enterprise in Gangtok district and want help to grow it. The cohort runs ${fact("sikkimCohortDates")}; apply by ${fact("applicationDeadline")}.`,
    time: "About 10 minutes, works on a phone",
    href: "/apply/local",
  },
  {
    door: "residency",
    label: "Founders globally",
    who: "You are building a company and want to live and build in Rey, for the dates that suit you, and give time to founders from Sikkim.",
    time: "About 25 minutes, saves as you go",
    href: "/apply/residency",
  },
];

export const applyPage = {
  path: "/apply",
  title: "Apply",
  description:
    "Choose the RASTA application that fits you: founders from Sikkim, or founders from anywhere for the residency in Rey.",
  heading: "Apply",
  intro: "Choose the application that fits you; each one saves your answers as you go.",
} satisfies PageCopy;

export const applyForms = {
  local: {
    path: "/apply/local",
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
