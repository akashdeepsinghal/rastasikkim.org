import "server-only";

/*
 * Every fact the site may state, in one place (CLAUDE.md, Content rules).
 *
 * What counts as a fact here: numbers, dates, superlatives, named events and
 * partners, Rey facility statuses, contact details, external URLs, and anything
 * the plan lists as an open question (plan section M). Programme design copy
 * that the plan does not question lives in the page content files instead.
 *
 * Only facts with `confirmed: true` render as written. Everything else renders
 * as "[TBC: label]", which blocks a production build (scripts/check-tbc.mjs).
 * To confirm a fact: set the value, the source and asOf, then flip `confirmed`.
 *
 * This module is server-only so unconfirmed facts are always rendered into the
 * prerendered HTML, where the build check can see them.
 */

type FactBase = {
  /** Shown inside [TBC: ...] while unconfirmed. Plain words, no em dashes. */
  label: string;
  /** Where the value comes from. */
  source: string;
  /** ISO date the source states, or the date it was checked. */
  asOf: string;
  confirmed: boolean;
  /** Internal note for the team. Never rendered. */
  note?: string;
};

export type TextFact = FactBase & { kind: "text"; value: string };
export type ListFact = FactBase & { kind: "list"; items: readonly string[] };
export type Fact = TextFact | ListFact;

const text = (fact: Omit<TextFact, "kind">): TextFact => ({ kind: "text", ...fact });
const list = (fact: Omit<ListFact, "kind">): ListFact => ({ kind: "list", ...fact });

const KICKOFF = "2026-12-11";
const BRIEF = "CLAUDE.md and the RASTA website and platform plan; confirmed at the Phase 1 kickoff";
const PLAN = "RASTA website and platform plan (not yet confirmed by the team)";

export const facts = {
  // RASTA
  rastaExpansion: text({
    value: "Reach, Advise, Support, Train, Accelerate",
    label: "what RASTA stands for",
    source: "CLAUDE.md",
    asOf: KICKOFF,
    confirmed: true,
  }),
  runBy: text({
    value: "Sarvahitey with the District Administration, Gangtok",
    label: "who runs RASTA",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  stateVision: text({
    value: "Sikkim's One Family, One Entrepreneur vision",
    label: "the state vision RASTA is aligned with",
    source: `${PLAN}, section A`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  localFounderCount: text({
    value: "50",
    label: "number of local founders, 50 or 60",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Positioning brief says 50; the proposal says 60. The plan uses 50 until the team decides.",
  }),
  localFounderPrograms: text({
    value: "Sun Talks PAILA and Sikkim RISE",
    label: "earlier programmes many local founders come from",
    source: `${PLAN}, section A`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  foundersMet: text({
    value: "40+ local founders and team members",
    label: "how many local founders and team members RASTA has met",
    source: `${PLAN}, sections B and E`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  meetups: list({
    items: [
      "Entrepreneurs Coffee Meetup at Sikkim Coffee",
      "Adda Evening with Gangtok founders",
      "Chai pe Charcha with the District Collector",
    ],
    label: "meetups held so far",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),

  // Local enterprise framework
  desks: list({
    items: [
      "Legal and compliance",
      "Marketing and content",
      "Mentorship and market connect",
      "Technology",
      "Finance",
      "Soft skills",
      "HR and interns",
    ],
    label: "the support desks",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  tracks: list({
    items: [
      "Market and sales",
      "Operations",
      "Finance and compliance",
      "People and owner capacity",
      "Funding readiness",
    ],
    label: "the growth tracks",
    source: `${BRIEF}; RASTA Business Stage Framework`,
    asOf: KICKOFF,
    confirmed: true,
  }),
  stages: list({
    items: ["Identified", "Trained", "Formalised", "Ready to sell", "Selling", "Growth ready"],
    label: "the growth stages",
    source: `${BRIEF}; RASTA Business Stage Framework`,
    asOf: KICKOFF,
    confirmed: true,
  }),
  levelRule: text({
    value:
      "A business's level is set by its weakest track, and each month it picks 1 to 3 milestones to work on next.",
    label: "how a business's level is set",
    source: `${PLAN}, sections I and M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  localCommitment: text({
    value: "2 to 3 hours a week and the Friday review",
    label: "time local founders commit each week",
    source: `${PLAN}, section G`,
    asOf: KICKOFF,
    confirmed: false,
  }),

  // Yakten, Gumpadara, Rey
  yaktenPlace: text({
    value: "Yakten, Pakyong",
    label: "where Yakten is",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  yaktenTitle: text({
    value: "India's first digital nomad village",
    label: "Yakten's title",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  yaktenDate: text({
    value: "14 July 2025",
    label: "the date Yakten became a digital nomad village",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  yaktenHosts: text({
    value: "Limbu and Sherpa homestay families",
    label: "the families who hosted in Yakten",
    source: `${PLAN}, section A`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  yaktenFamilies: text({
    value: "",
    label: "number of Yakten homestay families",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Sources disagree: 10 (press, July 2025), 11 (proposal draft), 22 (latest proposal).",
  }),
  yaktenRooms: text({
    value: "",
    label: "number of Yakten homestay rooms",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Sources disagree: 22 (press, July 2025), 24 (proposal draft), 44 (latest proposal).",
  }),
  yaktenTravellers: text({
    value: "",
    label: "number of travellers Yakten has hosted",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Latest proposal says 500+. Needs one dated, signed-off set.",
  }),
  yaktenNationalities: text({
    value: "",
    label: "number of nationalities Yakten has hosted",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Latest proposal says 11. Needs one dated, signed-off set.",
  }),
  yaktenNights: text({
    value: "",
    label: "number of guest nights in Yakten",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Latest proposal says 6,600+. Needs one dated, signed-off set.",
  }),
  gumpadaraPlace: text({
    value: "Gumpadara, Soreng",
    label: "where Gumpadara is",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  gumpadaraDate: text({
    value: "August 2026",
    label: "when the model reached Gumpadara",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  gumpadaraCommunity: text({
    value: "a Sherpa village",
    label: "Gumpadara's community",
    source: `${PLAN}, section A`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  reyTitle: text({
    value: "India's first startup village",
    label: "Rey's title",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
    note: "A superlative claim; worth keeping a source on file.",
  }),
  reyDistance: text({
    value: "about 20 km from Gangtok",
    label: "Rey's distance from Gangtok",
    source: BRIEF,
    asOf: KICKOFF,
    confirmed: true,
  }),
  reyAdminName: text({
    value: "Rey Mendu GPU",
    label: "Rey's administrative name, Rey Mendu or Rey Mindu",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  reyCommunity: text({
    value: "a Lepcha village",
    label: "Rey's community",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),

  // Rey facilities: value is Live, Being built or Planned; asOf is the "last updated" date.
  facilityHomestays: text({
    value: "",
    label: "homestays status",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  facilityInternet: text({
    value: "",
    label: "internet status",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  facilityPowerBackup: text({
    value: "",
    label: "power backup status",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  facilityCoworking: text({
    value: "Being built",
    label: "coworking space status",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  facilityMusicLibrary: text({
    value: "Planned",
    label: "music library status",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  facilityCommunitySpaces: text({
    value: "Planned",
    label: "community spaces status",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),

  // Residency terms (plan section M)
  applicationsOpen: text({
    value: "Applications open",
    label: "whether applications are open",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  cohortName: text({
    value: "Cohort 1",
    label: "name of the first cohort",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  cohortDates: text({
    value: "",
    label: "cohort dates",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  applicationDeadline: text({
    value: "",
    label: "application deadline",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  residencyLength: text({
    value: "",
    label: "length of the residency",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  cohortSize: text({
    value: "",
    label: "number of founders per cohort",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  residencyStay: text({
    value: "A place to live and work",
    label: "living arrangements and terms for resident founders",
    source: `${PLAN}, sections E and M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  residencyCommitment: text({
    value: "A few hours a week on one of the support desks, and openings for local interns",
    label: "what resident founders give in return",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  eligibility: text({
    value: "Idea stage to early revenue, any sector, solo founders or teams",
    label: "who is eligible for the residency",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  hostCommitment: text({
    value: "",
    label: "what homestay families commit to",
    source: `${PLAN}, section F`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  decisionTimeline: text({
    value: "",
    label: "how long selection takes",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  permitGuidance: text({
    value: "",
    label: "permit guidance for international founders (Restricted Area Permit)",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Explain the permit on /rey with an official source; no promise of sponsorship.",
  }),
  travelRoutes: text({
    value: "",
    label: "how to reach Rey from Bagdogra and Gangtok",
    source: `${PLAN}, section F`,
    asOf: KICKOFF,
    confirmed: false,
  }),

  // Contact and links
  reyMapUrl: text({
    value: "",
    label: "Google Maps link for Rey",
    source: `${PLAN}, section F`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  contactEmail: text({
    value: "",
    label: "contact email",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  contactPhone: text({
    value: "",
    label: "contact phone number",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  nomadSikkimUrl: text({
    value: "",
    label: "Nomad Sikkim link",
    source: `${PLAN}, section D`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  sarvahiteyUrl: text({
    value: "",
    label: "Sarvahitey link",
    source: `${PLAN}, section D`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  socialLinks: text({
    value: "",
    label: "social links",
    source: `${PLAN}, section D`,
    asOf: KICKOFF,
    confirmed: false,
  }),
} satisfies Record<string, Fact>;

export type FactKey = keyof typeof facts;
type FactKeyOfKind<K extends Fact["kind"]> = {
  [P in FactKey]: (typeof facts)[P]["kind"] extends K ? P : never;
}[FactKey];
export type TextFactKey = FactKeyOfKind<"text">;
export type ListFactKey = FactKeyOfKind<"list">;

export function tbc(label: string): string {
  return `[TBC: ${label}]`;
}

export function isTbc(value: string): boolean {
  return value.includes("[TBC");
}

function usable(fact: Fact): boolean {
  if (!fact.confirmed) return false;
  return fact.kind === "text" ? fact.value.trim() !== "" : fact.items.length > 0;
}

/** The fact's value if confirmed, otherwise "[TBC: label]". */
export function factText(key: TextFactKey): string {
  const fact: TextFact = facts[key];
  return usable(fact) ? fact.value : tbc(fact.label);
}

/** The list if confirmed, otherwise null (render a TBC marker instead). */
export function factItems(key: ListFactKey): readonly string[] | null {
  const fact: ListFact = facts[key];
  return usable(fact) ? fact.items : null;
}

const numberWords = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

/** How many items a confirmed list has, as a word ("seven") or digits, otherwise a TBC marker. */
export function factCount(key: ListFactKey, style: "word" | "digits" = "word"): string {
  const items = factItems(key);
  if (!items) return tbc(`number of ${facts[key].label}`);
  const n = items.length;
  return style === "word" && n <= 10 ? (numberWords[n] ?? String(n)) : String(n);
}

/** True when a URL fact is confirmed and safe to link to. */
export function factUrl(key: TextFactKey): string | null {
  const value = factText(key);
  return !isTbc(value) && /^https?:\/\//.test(value) ? value : null;
}
