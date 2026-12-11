import { c, count, fact, type Copy, type Cta } from "@/content/copy";
import type { TextFactKey } from "@/content/facts";
import { photos, type PhotoRef } from "@/content/photos";
import { applyPaths, doorNames, type Door } from "@/content/site";

// Homepage copy (plan section E, revised 11 Dec 2026): two paths, founders from Sikkim
// and founders globally, plus a section on Nomad Sikkim. Facts come from
// content/facts.ts and render as [TBC] until confirmed.

export const hero = {
  headline: "Sikkim is a place to build.",
  supporting: c`RASTA accelerates founders from Sikkim and brings founders from across India and the world to Rey, ${fact("reyTitle")}, where they build their companies and mentor local businesses.`,
  status: c`${fact("applicationsOpen")} until ${fact("applicationDeadline")} · Sikkim cohort: ${fact("sikkimCohortDates")}`,
  primary: { label: "Apply", href: "/apply" } satisfies Cta,
  secondary: { label: "See how RASTA works", href: "#paths" } satisfies Cta,
  photo: photos.foundersMeetup satisfies PhotoRef,
};

export const nomadSikkim = {
  headline: "From the creators of Nomad Sikkim",
  supporting: c`RASTA is built by the team behind Nomad Sikkim, which made Yakten ${fact("yaktenTitle")} on ${fact("yaktenDate")}, opened Gumpadara in ${fact("gumpadaraDate")} and is now building Rey.`,
  figures: [
    { fact: "yaktenTravellers", label: "travellers hosted" },
    { fact: "yaktenNationalities", label: "nationalities hosted" },
    { fact: "yaktenNights", label: "guest nights" },
  ] satisfies { fact: TextFactKey; label: string }[],
  award: c`Nomad Sikkim won ${fact("nomadSikkimAward")}.`,
  /** Where and when the figures come from, shown under them. */
  figuresSource: "Yakten figures from Nomad Sikkim records, July 2025 to November 2026.",
  link: { label: "Visit Nomad Sikkim" },
};

export type DoorPanel = {
  door: Door;
  name: string;
  detail: Copy;
  line: Copy;
  href: string;
  photo: PhotoRef;
};

export const doors = {
  headline: "Find your path.",
  panels: [
    {
      door: "local",
      name: doorNames.local,
      detail: c`Cohort: ${fact("sikkimCohortDates")}`,
      line: "Support desks, mentors and market access to grow your business.",
      href: "/local-founders",
      photo: photos.coffeeMeetup,
    },
    {
      door: "residency",
      name: doorNames.residency,
      detail: "Residency in Rey, for the dates that suit you",
      line: c`Live and build in ${fact("reyTitle")}, and mentor local businesses in return.`,
      href: "/residency",
      photo: photos.reyMonastery,
    },
  ] satisfies DoorPanel[],
};

export const grow = {
  eyebrow: doorNames.local,
  headline: "Grow your business, with a team behind you.",
  supporting: c`RASTA works with ${fact("localFounderCount")} founders in Gangtok district. Each business gets a growth plan and help from ${count("desks")} support desks, and we measure how far it climbs.`,
  cohort: c`The cohort runs ${fact("sikkimCohortDates")} and closes at ${fact("investorSummit")}. Apply by ${fact("applicationDeadline")}.`,
  desksLabel: "The support desks",
  ladderLabel: "How a business climbs",
  primary: applyPaths.local,
  secondary: { label: "Learn more", href: "/local-founders" } satisfies Cta,
  photo: "a founder from Sikkim at work" satisfies PhotoRef,
};

export type Facility = { name: string; status: TextFactKey; photo: PhotoRef };

export const build = {
  eyebrow: doorNames.residency,
  headline: c`Build your company from ${fact("reyTitle")}.`,
  supporting: c`Live and work in Rey, ${fact("reyCommunity")} ${fact("reyDistance")}, with other founders and mentors, for the dates that suit you. In return, give time to founders from Sikkim and young people.`,
  youGet: {
    title: "You get",
    items: [
      c`${fact("residencyStay")}`,
      "A founder community",
      "Mentors and expert sessions",
      c`Market Connect and ${fact("investorSummit")}`,
    ] satisfies Copy[],
  },
  youGive: {
    title: "You give",
    items: [c`${fact("residencyCommitment")}`] satisfies Copy[],
  },
  facilitiesLabel: "Rey today",
  facilities: [
    { name: "Homestays", status: "facilityHomestays", photo: "a homestay in Rey" },
    { name: "Coworking space", status: "facilityCoworking", photo: "the Rey coworking space" },
    {
      name: "Music library",
      status: "facilityMusicLibrary",
      photo: "the site of the Rey music library",
    },
  ] satisfies Facility[],
  primary: applyPaths.residency,
  secondary: { label: "Explore Rey", href: "/rey" } satisfies Cta,
};

export const loop = {
  headline: "Everyone builds something.",
  intro:
    "The two paths feed each other, and the village gains too. That loop is what makes RASTA different.",
  steps: [
    "Founders globally mentor founders from Sikkim and hire local interns.",
    "Founders from Sikkim grow their businesses and supply the village.",
    "Rey's homestay families earn from the founders' stays and meals, and learn from the founders who live with them.",
  ],
};

export type Stop = { place: Copy; when: Copy; photo: PhotoRef };

export const story = {
  eyebrow: "From Yakten to Rey",
  headline: "We have done this before.",
  supporting: c`On ${fact("yaktenDate")}, Yakten became ${fact("yaktenTitle")}. Guests who came to work from the mountains ended up mentoring ${fact("businessesMentored")} local businesses. Rey makes that exchange the point.`,
  stops: [
    { place: c`${fact("yaktenPlace")}`, when: c`${fact("yaktenDate")}`, photo: photos.yaktenDidis },
    {
      place: c`${fact("gumpadaraPlace")}`,
      when: c`${fact("gumpadaraDate")}`,
      photo: photos.gumpadaraFamilies,
    },
    { place: "Rey, Gangtok", when: "Now", photo: photos.reyFields },
  ] satisfies Stop[],
  primary: { label: "Our story", href: "/about" } satisfies Cta,
};

export const community = {
  headline: "Already in motion.",
  spokenWith: c`We have spoken with ${fact("foundersMet")}.`,
  photo: photos.chaiPeCharcha satisfies PhotoRef,
  primary: { label: "Meet the community", href: "/community" } satisfies Cta,
};

export const questions = {
  headline: "Questions people ask.",
  primary: { label: "All questions", href: "/faq" } satisfies Cta,
};
