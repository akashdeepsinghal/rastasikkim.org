import { c, count, fact, type Copy } from "@/content/copy";
import type { TextFactKey } from "@/content/facts";
import type { Door } from "@/content/site";

// Copy for every page except the homepage (plan section F). Phase 1 placeholder copy:
// structure and headings from the plan, facts from content/facts.ts.

export type PageMeta = { path: string; title: string; description: string };

export type PageCopy = PageMeta & {
  eyebrow?: string;
  heading: Copy;
  /** One sentence that answers what the page is about (CLAUDE.md). */
  intro: Copy;
  /** The door the Apply band offers; omit for all three. */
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
  title: "For local founders",
  description:
    "How RASTA helps founders in Gangtok district grow their business with support desks, mentors, market access and a clear growth path.",
  eyebrow: "Grow in Gangtok",
  heading: "Grow your business, with a team behind you.",
  intro: c`RASTA helps founders of startups, businesses and enterprises in Gangtok district grow, with ${count("desks")} support desks and a clear way to measure progress.`,
  door: "local",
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
      "Market Connect and Investor Connect",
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
  },
  callback: { label: "Prefer to talk? Request a call", href: "/contact" },
} satisfies PageCopy & Record<string, unknown>;

export const residency = {
  path: "/residency",
  title: "Founders' residency",
  description:
    "A founders' residency in Rey, Sikkim: live and build with other founders and mentors, and give time to local founders in return.",
  eyebrow: "Build in Rey",
  heading: c`Build your company from ${fact("reyTitle")}.`,
  intro: c`The RASTA residency brings founders from across India and the world to live and build in Rey, ${fact("reyDistance")}, and asks them to give time to local founders in return.`,
  door: "residency",
  glance: {
    id: "at-a-glance",
    heading: "The residency at a glance",
    rows: [
      { label: "Length", value: fact("residencyLength") },
      { label: "Founders per cohort", value: fact("cohortSize") },
      { label: "Dates", value: fact("cohortDates") },
      { label: "Apply by", value: fact("applicationDeadline") },
    ],
  },
  week: {
    id: "a-week-in-rey",
    heading: "A week in Rey",
    paragraphs: ["[TBC: a typical week in Rey, once the programme schedule is set]"],
  },
  youGet: {
    id: "what-you-get",
    heading: "What you get",
    items: [
      c`${fact("residencyStay")}`,
      "A founder community",
      "Mentors and expert sessions",
      "Market Connect and Investor Connect",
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
        c`${fact("eligibility")}`,
        "Solo founders, or a team: the lead founder applies and adds co-founders",
        "Founders from across India and the world",
        "Founders who want to give time to local businesses and young people",
      ],
    },
    notAFit: {
      heading: "Not a fit",
      items: [
        "Looking for a holiday base or a place to work remotely for a few weeks",
        "Unable to give time to local founders while in Rey",
      ],
    },
    international: c`International founders are welcome. ${fact("permitGuidance")}.`,
  },
} satisfies PageCopy & Record<string, unknown>;

export const homestays = {
  path: "/homestays",
  title: "For homestay owners",
  description:
    "Training for Rey's homestay families to host founders who come to live and work in the village, to a world-class standard.",
  eyebrow: "Host in Rey",
  heading: "Host the world, from your home.",
  intro:
    "RASTA trains Rey's homestay families to host the founders who come to live and work in the village, to a world-class standard.",
  door: "host",
  training: {
    heading: "What the training covers",
    items: ["Hospitality", "Hygiene", "Online listings", "Pricing", "Guest experience"],
  },
  commitment: {
    heading: "What your family commits to",
    paragraphs: [c`${fact("hostCommitment")}.`],
  },
  yakten: {
    heading: "What Yakten's families found",
    paragraphs: [
      c`In Yakten, ${fact("yaktenHosts")} have hosted guests from ${fact("yaktenNationalities")} countries.`,
      "[TBC: the Yakten story in the families' own words]",
    ],
  },
  join: {
    heading: "How to join",
    paragraphs: [
      c`Fill in a short form, or call ${fact("contactPhone")}. The team will visit your home.`,
    ],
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
  groups: [
    {
      heading: "Living",
      items: [
        { name: "Homestays", status: "facilityHomestays" },
        { name: "Power backup", status: "facilityPowerBackup" },
      ],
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
      items: [
        { name: "Music library", status: "facilityMusicLibrary" },
        { name: "Community spaces", status: "facilityCommunitySpaces" },
      ],
    },
  ] satisfies { heading: string; items: FacilityItem[] }[],
  travel: { heading: "Getting there", paragraphs: [c`${fact("travelRoutes")}.`] },
  permits: {
    heading: "Permits for international founders",
    paragraphs: [c`${fact("permitGuidance")}.`],
  },
  map: { heading: "Map", label: "Open Rey in Google Maps" },
  gallery: {
    heading: "Photos",
    photos: [
      "the path through Rey village",
      "a homestay window in Rey",
      "the valley seen from Rey",
    ],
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
  photos: [
    "the Entrepreneurs Coffee Meetup",
    "an Adda evening with Gangtok founders",
    "Chai pe Charcha with the District Collector",
    "founders at a RASTA meetup",
  ],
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
          "Sikkim's startup ecosystem. It accelerates local founders in Gangtok, runs a founders' residency in Rey and trains Rey's homestay families to host them.",
      },
      { label: "Run by", value: c`${fact("runBy")}` },
      { label: "Where", value: c`Gangtok district, and Rey, ${fact("reyDistance")}` },
      {
        label: "Who it is for",
        value:
          "Local founders in Gangtok district, founders from across India and the world, and homestay owners in Rey.",
      },
      { label: "How to apply", value: "Choose your path at www.rastasikkim.org/apply." },
      { label: "Contact", value: c`${fact("contactEmail")}` },
    ] satisfies { label: string; value: Copy }[],
  },
  story: {
    heading: "From Yakten to Rey",
    paragraphs: [
      c`On ${fact("yaktenDate")}, Yakten became ${fact("yaktenTitle")}. Remote professionals lived with ${fact("yaktenHosts")}, and the guests who came to work ended up mentoring local businesses.`,
      c`The model travelled to Gumpadara, ${fact("gumpadaraCommunity")}, in ${fact("gumpadaraDate")}. Rey is the next step: instead of remote workers, founders; instead of mentoring by chance, mentoring by design.`,
    ],
  },
  governance: {
    heading: "Who runs RASTA",
    paragraphs: [c`RASTA is run by ${fact("runBy")}, in line with ${fact("stateVision")}.`],
  },
  team: { heading: "The team", paragraphs: ["[TBC: team names and roles]"] },
} satisfies PageCopy & Record<string, unknown>;

export const faqPage = {
  path: "/faq",
  title: "Questions",
  description: "Answers about RASTA for local founders, resident founders and homestay owners.",
  heading: "Questions",
  intro:
    "Answers to the questions local founders, resident founders and homestay owners ask most, grouped by path.",
} satisfies PageCopy;

export const contact = {
  path: "/contact",
  title: "Contact",
  description: "How to reach the RASTA team.",
  heading: "Contact",
  intro:
    "Write to the RASTA team or ask for a call, whether you are a founder, a homestay owner, a mentor, a partner or the press.",
  email: c`Email: ${fact("contactEmail")}`,
  phone: c`Phone: ${fact("contactPhone")}`,
  form: "[TBC: contact form, wired to Supabase and email in a later step]",
} satisfies PageCopy & Record<string, unknown>;
