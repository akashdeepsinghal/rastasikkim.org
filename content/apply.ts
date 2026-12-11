import type { PageCopy } from "@/content/pages";
import type { Door } from "@/content/site";

// The application entry points (plan section G). The forms themselves arrive in steps 8 and 9.

export type ApplyChoice = {
  door: Door;
  label: string;
  who: string;
  time: string;
  href: string;
};

export const applyChoices: readonly ApplyChoice[] = [
  {
    door: "local",
    label: "Local founder",
    who: "You run a startup, business or enterprise in Gangtok district and want help to grow it.",
    time: "About 10 minutes, works on a phone",
    href: "/apply/local",
  },
  {
    door: "residency",
    label: "Founders' residency",
    who: "You are building a company and want to live and build in Rey, and give time to local founders.",
    time: "About 25 minutes, saves as you go",
    href: "/apply/residency",
  },
  {
    door: "host",
    label: "Homestay owner",
    who: "Your family runs a homestay in Rey, or plans to start one, and wants to host founders.",
    time: "About 3 minutes",
    href: "/apply/host",
  },
];

export const applyPage = {
  path: "/apply",
  title: "Apply",
  description:
    "Choose the RASTA application that fits you: local founder, founders' residency or homestay owner.",
  heading: "Apply",
  intro: "Choose the application that fits you; each one saves your answers as you go.",
} satisfies PageCopy;

export const applyForms = {
  local: {
    path: "/apply/local",
    title: "Apply as a local founder",
    description:
      "The RASTA application for founders of startups and businesses in Gangtok district.",
    heading: "Apply as a local founder",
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
  host: {
    path: "/apply/host",
    title: "Join as a host",
    description: "Tell RASTA about your homestay in Rey, and the team will get in touch.",
    heading: "Join as a host",
    intro:
      "This short form takes about 3 minutes; tell us about your homestay and the team will call you back.",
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
