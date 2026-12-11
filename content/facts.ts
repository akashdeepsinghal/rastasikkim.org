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

// Sources the team pointed to on 11 Dec 2026, in order of precedence.
const PROPOSAL_DATE = "2026-12-10";
const PROPOSAL = "Rey and RASTA: Proposal to Sun Pharma (December 2026)";
const NOMAD_SIKKIM = "nomadsikkim.org";
const CHECKED = "2026-12-11";

export const facts = {
  // RASTA
  rastaExpansion: text({
    value: "Reach, Advise, Support, Train, Accelerate",
    label: "what RASTA stands for",
    source: `${PROPOSAL}, p6; CLAUDE.md`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  runBy: text({
    value: "Sarvahitey with the District Administration, Gangtok",
    label: "who runs RASTA",
    source: `${PROPOSAL}, p1; CLAUDE.md`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  stateVision: text({
    value: "the Sikkim Chief Minister's mission, One Family, One Entrepreneur",
    label: "the state vision RASTA is aligned with",
    source: `${PROPOSAL}, p6`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  localFounderCount: text({
    value: "60",
    label: "number of local founders",
    source: `${PROPOSAL}, pp10 and 13 ("60 businesses")`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
    note: "CLAUDE.md and the positioning brief say about 50; the proposal says 60, and the team asked for the proposal to take precedence.",
  }),
  localFounderPrograms: text({
    value: "Sun Talks PAILA and Sikkim RISE",
    label: "earlier programmes many local founders come from",
    source: `${PROPOSAL}, pp6, 9 and 13`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  foundersMet: text({
    value: "40+ founders and teammates",
    label: "how many founders and teammates RASTA has met",
    source: `${PROPOSAL}, p8`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  meetups: list({
    items: [
      "Entrepreneurs Coffee Meetup at Sikkim Coffee",
      "A year-end Adda Evening for Gangtok entrepreneurs",
      "Chai pe Charcha for startups with the District Collector",
    ],
    label: "meetups held so far",
    source: `${PROPOSAL}, p8`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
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
    source: `${PROPOSAL}, pp10 and 19; ${BRIEF}`,
    asOf: PROPOSAL_DATE,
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
    source: `${PROPOSAL}, p12; RASTA Business Stage Framework`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  stages: list({
    items: ["Identified", "Trained", "Formalised", "Ready to sell", "Selling", "Growth ready"],
    label: "the growth stages",
    source: `${PROPOSAL}, p9; RASTA Business Stage Framework`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  levelRule: text({
    value:
      "A business's overall level is its weakest track. Each month it picks 1 to 3 focus milestones, and those decide which desks it works with.",
    label: "how a business's level is set",
    source: `${PROPOSAL}, p12`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  localCommitment: text({
    value: "2 to 3 hours a week and the Friday review",
    label: "time local founders commit each week",
    source: `${PLAN}, section G`,
    asOf: KICKOFF,
    confirmed: false,
    note: "The proposal confirms a weekly Friday review (pp10, 16) but states no weekly hours.",
  }),

  // Yakten, Gumpadara, Rey
  yaktenPlace: text({
    value: "Yakten, Pakyong",
    label: "where Yakten is",
    source: `${PROPOSAL}, p2; ${NOMAD_SIKKIM}/yakten`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  yaktenTitle: text({
    value: "India's first digital nomad village",
    label: "Yakten's title",
    source: `${PROPOSAL}, p2; ${NOMAD_SIKKIM}`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  yaktenDate: text({
    value: "14 July 2025",
    label: "the date Yakten became a digital nomad village",
    source: `${PROPOSAL}, p2`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  yaktenHosts: text({
    value: "Limbu homestay families",
    label: "the families who host in Yakten",
    source: `${PROPOSAL}, pp2 and 4`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
    note: "nomadsikkim.org says Limbu and Sherpa families; the proposal says Limbu and takes precedence.",
  }),
  yaktenFamilies: text({
    value: "22",
    label: "number of Yakten homestay families",
    source: `${PROPOSAL}, p2`,
    asOf: PROPOSAL_DATE,
    confirmed: false,
    note: "Sources disagree. Proposal p2: 22 families today, 8 at launch. Proposal p4: 11 Limbu families, 8 at launch. nomadsikkim.org: ten families, eight households at the start. Earlier: 10 (press, July 2025).",
  }),
  yaktenRooms: text({
    value: "44",
    label: "number of Yakten homestay rooms",
    source: `${PROPOSAL}, p2`,
    asOf: PROPOSAL_DATE,
    confirmed: false,
    note: "Sources disagree. Proposal p2: 44 rooms. nomadsikkim.org: twenty-two rooms. Earlier drafts: 22 and 24.",
  }),
  yaktenTravellers: text({
    value: "500+",
    label: "number of travellers Yakten has hosted",
    source: `${PROPOSAL}, p2 (Nomad Sikkim records, July 2025 to November 2026)`,
    asOf: "2026-11-30",
    confirmed: true,
  }),
  yaktenNationalities: text({
    value: "11",
    label: "number of nationalities Yakten has hosted",
    source: `${PROPOSAL}, p2 (Nomad Sikkim records, July 2025 to November 2026)`,
    asOf: "2026-11-30",
    confirmed: true,
  }),
  yaktenNights: text({
    value: "6,600+",
    label: "number of guest nights in Yakten",
    source: `${PROPOSAL}, p2 (Nomad Sikkim records, July 2025 to November 2026)`,
    asOf: "2026-11-30",
    confirmed: true,
  }),
  gumpadaraPlace: text({
    value: "Gumpadara, Soreng",
    label: "where Gumpadara is",
    source: `${PROPOSAL}, p4; ${NOMAD_SIKKIM}/gumpadara`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  gumpadaraDate: text({
    value: "August 2026",
    label: "when the model reached Gumpadara",
    source: `${PROPOSAL}, p4; ${NOMAD_SIKKIM}/gumpadara (opened 6 August 2026)`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  gumpadaraCommunity: text({
    value: "a Sherpa village",
    label: "Gumpadara's community",
    source: `${PROPOSAL}, p4; ${NOMAD_SIKKIM}`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  reyTitle: text({
    value: "India's first startup village",
    label: "Rey's title",
    source: `${PROPOSAL}, pp4 and 5; ${BRIEF}`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  reyDistance: text({
    value: "about 20 km from Gangtok",
    label: "Rey's distance from Gangtok",
    source: `${PROPOSAL}, pp4 and 5 ("20 km from Gangtok")`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  reyAdminName: text({
    value: "Rey Mendu GPU",
    label: "Rey's administrative name",
    source: `${PROPOSAL}, p5`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  reyCommunity: text({
    value: "a Lepcha village",
    label: "Rey's community",
    source: `${PROPOSAL}, pp4 and 5; ${NOMAD_SIKKIM}`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),

  // Rey facilities: value is Live, Being built or Planned; asOf is the "last updated" date.
  facilityHomestays: text({
    value: "Being built",
    label: "homestays status",
    source: `${PROPOSAL}, p5 (rooms being upgraded for long stays); ${NOMAD_SIKKIM}/rey`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  facilityInternet: text({
    value: "Being built",
    label: "internet status",
    source: `${PROPOSAL}, p5 (backup internet as part of the homestay upgrade)`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  facilityPowerBackup: text({
    value: "",
    label: "power backup status",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Not mentioned in the proposal or on nomadsikkim.org.",
  }),
  facilityCoworking: text({
    value: "Being built",
    label: "coworking space status",
    source: `${PROPOSAL}, pp5 and 7 (funding secured, MoU signed)`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  facilityMusicLibrary: text({
    value: "Planned",
    label: "music library status",
    source: `${PROPOSAL}, p5`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  facilityCommunitySpaces: text({
    value: "",
    label: "community spaces status",
    source: `${PLAN}, section E`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Not mentioned in the proposal or on nomadsikkim.org.",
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
    label: "residency cohort dates",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "The proposal dates the local programme (December 2026 to 15 March 2027) but not the residency.",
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
    value: "A homestay in Rey set up for long stays, with home-cooked Lepcha food",
    label: "where resident founders live",
    source: `${PROPOSAL}, p5`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
    note: "Says where founders live, not what it costs: costs stay 'To be announced' in the FAQ.",
  }),
  residencyCommitment: text({
    value:
      "Time with local businesses, homestay families and young people: mentoring, internships and buying local services",
    label: "what resident founders give in return",
    source: `${PROPOSAL}, pp5 and 6`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  eligibility: text({
    value: "Idea stage to early revenue, any sector, solo founders or teams",
    label: "who is eligible for the residency",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "The proposal says only 'founders from India and abroad'.",
  }),
  hostCommitment: text({
    value:
      "Families take part in hospitality and digital training, then host long-stay guests to a written hospitality standard",
    label: "what homestay families commit to",
    source: `${PROPOSAL}, pp10 and 11`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  decisionTimeline: text({
    value: "",
    label: "how long selection takes",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
  }),
  permitGuidance: text({
    value:
      "Foreign guests complete a short registration step to visit Sikkim, and the team walks you through it before you arrive",
    label: "permit guidance for international founders",
    source: `${NOMAD_SIKKIM}/yakten and /gumpadara (FAQ for foreign guests)`,
    asOf: CHECKED,
    confirmed: true,
    note: "Worded from Nomad Sikkim's FAQ. No promise of sponsorship.",
  }),
  travelRoutes: text({
    value: "",
    label: "how to reach Rey from Bagdogra and Gangtok",
    source: `${PLAN}, section F`,
    asOf: KICKOFF,
    confirmed: false,
    note: "nomadsikkim.org gives routes for Yakten and Gumpadara, not Rey.",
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
    note: "team@nomadsikkim.org is Nomad Sikkim's address, not RASTA's.",
  }),
  contactPhone: text({
    value: "",
    label: "contact phone number",
    source: `${PLAN}, section M`,
    asOf: KICKOFF,
    confirmed: false,
    note: "Nomad Sikkim's WhatsApp number is not RASTA's.",
  }),
  nomadSikkimUrl: text({
    value: "https://www.nomadsikkim.org/",
    label: "Nomad Sikkim link",
    source: NOMAD_SIKKIM,
    asOf: CHECKED,
    confirmed: true,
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
    note: "Nomad Sikkim's Instagram and LinkedIn are not RASTA's.",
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
