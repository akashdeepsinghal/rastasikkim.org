import { c, count, fact, type Copy, type Cta } from "@/content/copy";
import type { TextFactKey } from "@/content/facts";
import { applyPaths, type Door } from "@/content/site";

// Homepage copy, ten sections (plan section E). Placeholder copy from the plan;
// facts come from content/facts.ts and render as [TBC] until confirmed.

export const hero = {
  headline: "Sikkim is a place to build.",
  supporting: c`RASTA accelerates local founders in Gangtok, hosts a founders' residency in Rey, ${fact("reyTitle")}, and helps Rey's homestay families host to a world-class standard.`,
  status: c`${fact("applicationsOpen")} · Local founders and Residency ${fact("cohortName")} · ${fact("cohortDates")}`,
  primary: { label: "Apply", href: "/apply" } satisfies Cta,
  secondary: { label: "See how RASTA works", href: "#paths" } satisfies Cta,
  photo: "people working together at the Gangtok entrepreneurs' meetup",
};

export type DoorPanel = {
  door: Door;
  name: string;
  audience: string;
  line: Copy;
  href: string;
  photo: string;
};

export const doors = {
  headline: "Find your path.",
  panels: [
    {
      door: "local",
      name: "Grow in Gangtok",
      audience: "For local founders",
      line: "Support desks, mentors and market access to grow your business.",
      href: "/local-founders",
      photo: "a local founder at work in Gangtok",
    },
    {
      door: "residency",
      name: "Build in Rey",
      audience: "For founders from India and the world",
      line: c`A founders' residency in ${fact("reyTitle")}.`,
      href: "/residency",
      photo: "founders working together in Rey",
    },
    {
      door: "host",
      name: "Host in Rey",
      audience: "For homestay owners",
      line: "Training to host founders to a world-class standard.",
      href: "/homestays",
      photo: "a Rey homestay ready for guests",
    },
  ] satisfies DoorPanel[],
};

export const grow = {
  eyebrow: "Grow in Gangtok",
  headline: "Grow your business, with a team behind you.",
  supporting: c`RASTA works with ${fact("localFounderCount")} founders in Gangtok district. Each business gets a growth plan and help from ${count("desks")} support desks, and we measure how far it climbs.`,
  desksLabel: "The support desks",
  ladderLabel: "How a business climbs",
  primary: applyPaths.local,
  secondary: { label: "Learn more", href: "/local-founders" } satisfies Cta,
  photo: "a local founder at work",
};

export type Facility = { name: string; status: TextFactKey; photo: string };

export const build = {
  eyebrow: "Build in Rey",
  headline: c`Build your company from ${fact("reyTitle")}.`,
  supporting: c`Live and work in Rey, ${fact("reyCommunity")} ${fact("reyDistance")}, with other founders and mentors. In return, give time to local founders and young people.`,
  youGet: {
    title: "You get",
    items: [
      c`${fact("residencyStay")}`,
      "A founder community",
      "Mentors and expert sessions",
      "Market Connect and Investor Connect",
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

export const host = {
  eyebrow: "Host in Rey",
  headline: "Host the world, from your home.",
  supporting:
    "We help Rey's homestay families welcome founders all year round: hospitality, hygiene, online listings, pricing and guest experience.",
  training: [
    "Hospitality and hygiene to one shared standard",
    "Online listings that show your home well",
    "Pricing that works through the year",
    "Looking after guests who stay for a long time",
  ],
  yakten: c`In Yakten, ${fact("yaktenHosts")} have hosted guests from ${fact("yaktenNationalities")} countries.`,
  primary: applyPaths.host,
  secondary: { label: "Learn more", href: "/homestays" } satisfies Cta,
  photo: "a Rey host family at their door, with their consent",
};

export const loop = {
  headline: "Everyone builds something.",
  intro: "The three paths feed each other. That loop is what makes RASTA different.",
  steps: [
    "Resident founders mentor local founders and hire local interns.",
    "Local founders supply the village and grow.",
    "Homestay families host the founders and earn all year.",
  ],
};

export type Stop = { place: Copy; when: Copy; photo: string };

export const story = {
  eyebrow: "From Yakten to Rey",
  headline: "We have done this before.",
  supporting: c`On ${fact("yaktenDate")}, Yakten became ${fact("yaktenTitle")}. Guests who came to work from the mountains ended up mentoring local businesses. Rey makes that exchange the point.`,
  stops: [
    { place: c`${fact("yaktenPlace")}`, when: c`${fact("yaktenDate")}`, photo: "Yakten" },
    { place: c`${fact("gumpadaraPlace")}`, when: c`${fact("gumpadaraDate")}`, photo: "Gumpadara" },
    { place: "Rey, Gangtok", when: "Now", photo: "Rey" },
  ] satisfies Stop[],
  /** Shown only once confirmed; no Yakten numbers until the team signs off one set. */
  figures: [
    { fact: "yaktenTravellers", label: "travellers hosted" },
    { fact: "yaktenNationalities", label: "nationalities hosted" },
    { fact: "yaktenNights", label: "guest nights" },
  ] satisfies { fact: TextFactKey; label: string }[],
  /** Where and when the figures come from, shown under them. */
  figuresSource: "Nomad Sikkim records, July 2025 to November 2026.",
  primary: { label: "Our story", href: "/about" } satisfies Cta,
};

export const community = {
  headline: "Already in motion.",
  spokenWith: c`We have spoken with ${fact("foundersMet")}.`,
  photo: "the Gangtok entrepreneurs' meetup",
  primary: { label: "Meet the community", href: "/community" } satisfies Cta,
};

export const questions = {
  headline: "Questions people ask.",
  primary: { label: "All questions", href: "/faq" } satisfies Cta,
};
