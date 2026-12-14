import { c, count, fact, type Copy } from "@/content/copy";
import type { TextFactKey } from "@/content/facts";
import { partners } from "@/content/home";
import { photos, type PhotoRef } from "@/content/photos";
import type { Door } from "@/content/site";

// Copy for every page except the homepage (plan section F). Phase 1 placeholder copy:
// structure and headings from the plan, facts from content/facts.ts.

export type PageMeta = { path: string; title: string; description: string };

export type PageCopy = PageMeta & {
  eyebrow?: string;
  heading: Copy;
  /** One sentence that answers what the page is about (CLAUDE.md). */
  intro: Copy;
  /** The path the Apply band offers; omit for both. */
  door?: Door;
};

export type CopySection = {
  id?: string;
  heading: string;
  paragraphs?: readonly Copy[];
  items?: readonly Copy[];
};

export const localFounders = {
  path: "/local-founders",
  title: "Founders from Sikkim",
  description:
    "How RASTA helps founders in Gangtok district grow their business with support desks, mentors, market access and a clear growth path.",
  eyebrow: "Founders from Sikkim",
  heading: "Grow your business, with a team behind you.",
  intro: c`RASTA helps founders of startups, businesses and enterprises in Gangtok district grow, with ${count("desks")} support desks and a clear way to measure progress.`,
  door: "local",
  cohort: {
    id: "the-cohort",
    heading: "The cohort",
    paragraphs: [
      c`The cohort runs ${fact("sikkimCohortDates")} and closes at ${fact("investorSummit")}.`,
      c`Applications are open until ${fact("applicationDeadline")}.`,
    ],
  },
  who: {
    heading: "Who it is for",
    paragraphs: [
      c`${fact("localFounderCount")} founders of startups, businesses and enterprises in Gangtok district, many from ${fact("localFounderPrograms")}.`,
    ],
  },
  desks: {
    heading: "Support desks and growth tracks",
    paragraphs: [
      "Each desk is a team that works with you on one part of the business. The growth tracks are how we look at where your business stands today.",
    ],
  },
  progress: {
    heading: "How progress is measured",
    paragraphs: [c`${fact("levelRule")}`],
  },
  month: {
    heading: "What a month looks like",
    items: [
      "Sessions with the support desks",
      "A Friday review of your plan",
      "An Adda evening with other founders",
      c`Market Connect, and ${fact("investorSummit")} at the end`,
    ],
  },
  expected: {
    heading: "What we ask of you",
    paragraphs: [
      c`Your time: ${fact("localCommitment")}.`,
      "Your plan: a growth plan you agree with the team and work on each month.",
    ],
  },
  met: {
    heading: "Founders we have met",
    paragraphs: [c`We have spoken with ${fact("foundersMet")}.`],
    photos: [photos.coffeeMeetup, photos.chaiPeCharcha] satisfies PhotoRef[],
  },
  callback: { label: "Prefer to talk? Request a call", href: "/contact" },
} satisfies PageCopy & Record<string, unknown>;

export const residency = {
  path: "/residency",
  title: "Founders globally",
  description:
    "A founders' residency in Rey, Sikkim, for founders from anywhere: live and build with other founders and mentors, for the dates that suit you, and give time to founders from Sikkim in return.",
  eyebrow: "Founders globally",
  heading: c`Build your company from ${fact("reyTitle")}.`,
  intro: c`The RASTA residency brings founders from across India and the world to live and build in Rey, ${fact("reyDistance")}, for the dates that suit them, and asks them to give time to founders from Sikkim in return.`,
  door: "residency",
  glance: {
    id: "at-a-glance",
    heading: "The residency at a glance",
    rows: [
      { label: "Where", value: c`Rey, ${fact("reyCommunity")} ${fact("reyDistance")}` },
      { label: "Dates", value: c`${fact("residencyDates")}. There is no fixed cohort.` },
      { label: "How to apply", value: "Online, in about 25 minutes. Your answers save as you go." },
    ] satisfies { label: string; value: Copy }[],
  },
  youGet: {
    id: "what-you-get",
    heading: "What you get",
    items: [
      c`${fact("residencyStay")}`,
      "A founder community",
      "Mentors and expert sessions",
      c`Market Connect and ${fact("investorSummit")}`,
    ],
  },
  youGive: {
    id: "what-you-give",
    heading: "What you give",
    items: [c`${fact("residencyCommitment")}`],
  },
  whoShouldApply: {
    id: "who-should-apply",
    heading: "Who should apply",
    goodFit: {
      heading: "A good fit",
      items: [
        "Solo founders, or a team: the lead founder applies and adds co-founders",
        "Founders from across India and the world",
        "Founders who want to give time to local businesses and young people",
      ],
    },
    notAFit: {
      heading: "Not a fit",
      items: [
        "Looking for a holiday base or a place to work remotely for a few weeks",
        "Unable to give time to founders from Sikkim while in Rey",
      ],
    },
    international: c`International founders are welcome. ${fact("permitGuidance")}.`,
  },
} satisfies PageCopy & Record<string, unknown>;

export type FacilityItem = { name: string; status: TextFactKey };

export const rey = {
  path: "/rey",
  title: "Rey village",
  description:
    "Rey, near Gangtok in Sikkim: what is live, being built and planned for founders who come to live and work there.",
  eyebrow: "The place",
  heading: "Rey",
  intro: c`Rey is the village ${fact("reyDistance")} where resident founders live and work, and every facility on this page is marked Live, Being built or Planned.`,
  door: "residency",
  adminName: c`Administrative name: ${fact("reyAdminName")}.`,
  families: {
    heading: "Rey's homestay families",
    paragraphs: [
      "Resident founders live with Rey's homestay families. The founders' stays and meals bring the families a steady income, and the families learn from the founders living with them, through mentoring and everyday conversation.",
    ],
  },
  groups: [
    {
      heading: "Living",
      items: [{ name: "Homestays", status: "facilityHomestays" }],
    },
    {
      heading: "Working",
      items: [
        { name: "Internet", status: "facilityInternet" },
        { name: "Coworking space", status: "facilityCoworking" },
      ],
    },
    {
      heading: "Community",
      items: [{ name: "Music library", status: "facilityMusicLibrary" }],
    },
  ] satisfies { heading: string; items: FacilityItem[] }[],
  travel: {
    heading: "Getting there",
    paragraphs: [
      c`Rey is ${fact("reyDistance")} by road. Write to ${fact("contactEmail")} and we will help you plan the journey.`,
    ],
  },
  permits: {
    heading: "Permits for international founders",
    paragraphs: [c`${fact("permitGuidance")}.`],
  },
  map: { heading: "Map", label: "Open Rey in Google Maps" },
  lead: photos.reyMonastery satisfies PhotoRef,
  gallery: {
    heading: "Photos",
    photos: [photos.reyFields, photos.reyStream] satisfies PhotoRef[],
  },
} satisfies PageCopy & Record<string, unknown>;

export const communityPage = {
  path: "/community",
  title: "Community",
  description: "The founders, mentors and families behind RASTA in Gangtok and Rey.",
  heading: "The RASTA community",
  intro:
    "RASTA's community is the founders, mentors and homestay families in Gangtok and Rey who meet, learn and build together.",
  meetups: { heading: "Meetups so far" },
  met: { heading: "Who we have met", paragraphs: [c`We have spoken with ${fact("foundersMet")}.`] },
  photos: [photos.coffeeMeetup, photos.chaiPeCharcha, photos.foundersMeetup] satisfies PhotoRef[],
} satisfies PageCopy & Record<string, unknown>;

export const about = {
  path: "/about",
  title: "About RASTA",
  description: "What RASTA is, where it comes from and who runs it.",
  heading: "About RASTA",
  intro: c`RASTA (${fact("rastaExpansion")}) is Sikkim's startup ecosystem, run by ${fact("runBy")}.`,
  glance: {
    heading: "RASTA at a glance",
    rows: [
      {
        label: "What",
        value:
          "Sikkim's startup ecosystem. It accelerates founders from Sikkim, and brings founders from across India and the world to build in Rey, where they mentor local businesses.",
      },
      { label: "Run by", value: c`${fact("runBy")}` },
      { label: "Where", value: c`Gangtok district, and Rey, ${fact("reyDistance")}` },
      {
        label: "Who it is for",
        value: "Founders from Sikkim, and founders from across India and the world.",
      },
      { label: "How to apply", value: "Choose your path at www.rastasikkim.org/apply." },
      { label: "Contact", value: c`${fact("contactEmail")}` },
    ] satisfies { label: string; value: Copy }[],
  },
  story: {
    heading: "From the creators of Nomad Sikkim",
    paragraphs: [
      c`RASTA comes from the team behind Nomad Sikkim. On ${fact("yaktenDate")}, Yakten became ${fact("yaktenTitle")}. Remote professionals lived with ${fact("yaktenHosts")}, and the guests who came to work ended up mentoring ${fact("businessesMentored")} local businesses.`,
      c`The model travelled to Gumpadara, ${fact("gumpadaraCommunity")}, in ${fact("gumpadaraDate")}. Rey is the next step: instead of remote workers, founders; instead of mentoring by chance, mentoring by design.`,
    ],
  },
  governance: {
    heading: "Who runs RASTA",
    paragraphs: [c`RASTA is run by ${fact("runBy")}, in line with ${fact("stateVision")}.`],
  },
  // The same organisations as the homepage partners section.
  partners: {
    heading: "Partners",
    items: partners.groups.map((group): Copy => {
      const [first, ...rest] = typeof group.role === "string" ? [group.role] : group.role;
      const lead =
        typeof first === "string" ? first.charAt(0).toLowerCase() + first.slice(1) : first;
      return [`${group.name}: `, ...(lead === undefined ? [] : [lead]), ...rest];
    }),
  },
} satisfies PageCopy & Record<string, unknown>;

export const faqPage = {
  path: "/faq",
  title: "Questions",
  description:
    "Answers about RASTA for founders from Sikkim and founders from across India and the world.",
  heading: "Questions",
  intro:
    "Answers to the questions founders from Sikkim and founders from across India and the world ask most, grouped by path.",
} satisfies PageCopy;

export const contact = {
  path: "/contact",
  title: "Contact",
  description: "How to reach the RASTA team.",
  heading: "Contact",
  intro:
    "Write to the RASTA team or call, whether you are a founder, a mentor, a partner or the press.",
  channels: { heading: "Write or call" },
} satisfies PageCopy & Record<string, unknown>;
