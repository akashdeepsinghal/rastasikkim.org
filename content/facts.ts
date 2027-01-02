import "server-only";

import { DESKS, STAGES, TRACKS } from "@/content/framework";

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
const TEAM = "Confirmed by the RASTA team, 11 Dec 2026";
// The written brief that refocused the site on the Sikkim founder programme.
const BRIEF_DATE = "2026-12-12";
const REFOCUS = "RASTA website refactor brief from the team, 12 Dec 2026";
const MOVED_DATE = "2027-01-02";
const MOVED = "Moved by the RASTA team, 2 Jan 2027";
const MONTHS_ONLY = "Asked for by the RASTA team, 24 Dec 2026: no exact date for the summit";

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
    value: "the District Administration, Gangtok, with Sarvahitey",
    label: "who runs RASTA",
    source: `${PROPOSAL}, p1; CLAUDE.md; District Administration named first at the team's request, 14 Dec 2026`,
    asOf: "2026-12-14",
    confirmed: true,
  }),
  initiativeOf: text({
    value: "Gangtok District Administration and Sarvahitey",
    label: "whose joint initiative RASTA is",
    source:
      "Confirmed by the RASTA team, 12 Dec 2026 (a joint initiative), with the Government of Sikkim logo to show beside it; the team renamed District Collectorate, Gangtok, Sikkim to Gangtok District Administrative Centre the same day, and asked on 14 Dec 2026 for it to be named before Sarvahitey; renamed Gangtok District Administration at the team's request, 24 Dec 2026",
    asOf: "2026-12-24",
    confirmed: true,
  }),
  stateVision: text({
    value: "the Sikkim Chief Minister's mission, One Family, One Entrepreneur",
    label: "the state vision RASTA is aligned with",
    source: `${PROPOSAL}, p6`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  oneFamilyAim: text({
    value: "at least one entrepreneurial initiative in every household",
    label: "what One Family, One Entrepreneur aims for",
    source:
      "Government of Sikkim (IPR) news, Awareness programme on State and Central Government MSME schemes held at Duga, Pakyong, 4 Apr 2026 (SEED Cell keynote); given by the RASTA team, 14 Dec 2026",
    asOf: "2026-04-04",
    confirmed: true,
    note: "Neither government article names RASTA. RASTA's alignment with the mission rests on stateVision (the proposal), not on these articles.",
  }),
  oneFamilyNewsDugaUrl: text({
    value:
      "https://www.sikkim.gov.in/media/news-announcement/news-info?name=Awareness+programme+on+State+and+Central+Government+MSME+schemes+held+at+Duga%2C+Pakyong",
    label: "Government of Sikkim news on One Family, One Entrepreneur (Duga, April 2026)",
    source: "Given by the RASTA team, 14 Dec 2026; read the same day",
    asOf: "2026-12-14",
    confirmed: true,
  }),
  oneFamilyNewsRhenockUrl: text({
    value:
      "https://www.sikkim.gov.in/media/news-announcement/news-info?name=Empowering+young+minds+through+State+and+Central+Government+MSME+schemes",
    label: "Government of Sikkim news on One Family, One Entrepreneur (Rhenock, March 2025)",
    source: "Given by the RASTA team, 14 Dec 2026; read the same day",
    asOf: "2026-12-14",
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
    items: DESKS,
    label: "the support desks",
    source: `${PROPOSAL}, pp10 and 19; ${BRIEF}`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  tracks: list({
    items: TRACKS,
    label: "the growth tracks",
    source: `${PROPOSAL}, p12; RASTA Business Stage Framework`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  stages: list({
    items: STAGES,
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
    value: "4 hours a week",
    label: "time founders from Sikkim commit each week",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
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
    label: "number of homestay families in the Nomad Sikkim network",
    source: `${REFOCUS} ("22 homestay families", listed as a verified figure); ${PROPOSAL}, p2`,
    asOf: BRIEF_DATE,
    confirmed: true,
    note: "The team confirmed 22 in writing on 12 Dec 2026. Older sources disagree: proposal p4 says 11 Limbu families, nomadsikkim.org says ten families. Shown with Nomad Sikkim's other figures, not as a Yakten-only count.",
  }),
  yaktenLaunchFamilies: text({
    value: "eight",
    label: "number of homestay families Yakten started with",
    source: `${REFOCUS}; ${PROPOSAL}, pp2 and 4 (8 at launch); ${NOMAD_SIKKIM} (eight households at the start)`,
    asOf: BRIEF_DATE,
    confirmed: true,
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
  businessesMentored: text({
    value: "15+",
    label: "local businesses mentored by long-staying guests in Yakten",
    source: `${PROPOSAL}, p3`,
    asOf: PROPOSAL_DATE,
    confirmed: true,
  }),
  nomadSikkimAward: text({
    value: "Gold at the SKOCH Award 2026",
    label: "Nomad Sikkim's award",
    source: `${PROPOSAL}, p2`,
    asOf: PROPOSAL_DATE,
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
    value: "Being built",
    label: "music library status",
    source: `${PROPOSAL}, p5 (planned); confirmed as being built by the RASTA team, 14 Dec 2026`,
    asOf: "2026-12-14",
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

  // The programme for founders from Sikkim
  applicationsOpen: text({
    value: "Applications open",
    label: "whether applications are open",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
  }),
  sikkimCohortDates: text({
    value: "January to March 2027",
    label: "dates of the programme for founders from Sikkim",
    source: MONTHS_ONLY,
    asOf: "2026-12-24",
    confirmed: true,
    note: "Was 4 January to 15 March 2027. The day the cohort begins is cohortStartDate.",
  }),
  applicationsOpenDate: text({
    value: "14 December 2026",
    label: "the date applications opened",
    source: TEAM,
    asOf: "2026-12-29",
    confirmed: true,
    note: "Was 1 December 2026 (refocus brief). The team corrected it on 29 December 2026.",
  }),
  resultsDate: text({
    value: "6 January 2027",
    label: "the date selection results are announced",
    source: MOVED,
    asOf: MOVED_DATE,
    confirmed: true,
    note: "Was 2 January 2027 (refocus brief). Also unlocks release in /admin (lib/admin/deadline.ts).",
  }),
  resultsMoved: text({
    value: "Moved from 2 January: we received many more applications than we expected.",
    label: "why the results date moved",
    source: MOVED,
    asOf: MOVED_DATE,
    confirmed: true,
  }),
  cohortStartDate: text({
    value: "9 January 2027",
    label: "the date the cohort begins",
    source: MOVED,
    asOf: MOVED_DATE,
    confirmed: true,
    note: "Was 4 January 2027 (refocus brief). Moved with the results date.",
  }),
  summitDate: text({
    value: "March 2027",
    label: "the month of the Impact Investors Summit",
    source: MONTHS_ONLY,
    asOf: "2026-12-24",
    confirmed: true,
    note: "Was 15 March 2027. The team asked for the month only.",
  }),
  programmeFee: text({
    value: "No programme fee",
    label: "what the programme costs founders",
    source: REFOCUS,
    asOf: BRIEF_DATE,
    confirmed: true,
  }),
  equity: text({
    value: "No equity taken",
    label: "whether RASTA takes equity",
    source: REFOCUS,
    asOf: BRIEF_DATE,
    confirmed: true,
  }),
  investorSummit: text({
    value: "the Impact Investors Summit",
    label: "the event that closes the programme in March",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
  }),
  applicationDeadline: text({
    value: "28 December 2026",
    label: "application deadline for founders from Sikkim",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
  }),

  // The residency for founders globally. Its pages stay live but are no longer linked from the homepage.
  residencyDates: text({
    value: "Flexible: apply for the dates that suit you",
    label: "residency dates",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
    note: "No cohort for founders globally: they apply for any dates.",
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
    value: "rastasikkim@gmail.com",
    label: "contact email",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
  }),
  contactPhone: text({
    value: "+91 77389 83120",
    label: "contact phone number",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
  }),
  nomadSikkimUrl: text({
    value: "https://www.nomadsikkim.org/",
    label: "Nomad Sikkim link",
    source: NOMAD_SIKKIM,
    asOf: CHECKED,
    confirmed: true,
  }),
  nomadSikkimReyUrl: text({
    value: "https://www.nomadsikkim.org/rey",
    label: "Nomad Sikkim's page about Rey",
    source: `${NOMAD_SIKKIM}/rey`,
    asOf: CHECKED,
    confirmed: true,
    note: "The homepage's Discover Rey link goes here while /rey still carries residency copy.",
  }),
  sarvahiteySince: text({
    value: "2015",
    label: "the year Sarvahitey started",
    source:
      "Given by the RASTA team, 12 Dec 2026 (an NGO since 2015), with Sarvahitey's vision and mission: education centres and 1000+ libraries in secluded communities across India",
    asOf: "2026-12-12",
    confirmed: true,
  }),
  sarvahiteyUrl: text({
    value: "https://sarvahitey.org/",
    label: "Sarvahitey link",
    source: TEAM,
    asOf: CHECKED,
    confirmed: true,
  }),
  sikkimInspiresUrl: text({
    value: "https://sikkiminspires.in/",
    label: "Sikkim Inspires link",
    source:
      "Given by the RASTA team, 12 Dec 2026, to add Sikkim Inspires to the team section; description read from sikkiminspires.in the same day",
    asOf: "2026-12-12",
    confirmed: true,
  }),
  districtAdministrationUrl: text({
    value: "https://gangtokdistrict.nic.in/",
    label: "District Administration, Gangtok link",
    source: "Given by the RASTA team, 14 Dec 2026, for the partners section",
    asOf: "2026-12-14",
    confirmed: true,
  }),
  districtCollector: text({
    value: "Mr. Rohan Agawane",
    label: "the District Collector, Gangtok",
    source: "Given by the RASTA team, 14 Dec 2026, for the partners section",
    asOf: "2026-12-14",
    confirmed: true,
  }),
  // RASTA's own accounts (Nomad Sikkim's Instagram and LinkedIn are not RASTA's).
  linkedinUrl: text({
    value: "https://www.linkedin.com/company/rasta-sikkim",
    label: "RASTA on LinkedIn",
    source: "Given by the RASTA team, 12 Dec 2026",
    asOf: "2026-12-12",
    confirmed: true,
  }),
  instagramUrl: text({
    value: "https://www.instagram.com/rasta.sikkim/",
    label: "RASTA on Instagram",
    source: "Given by the RASTA team, 12 Dec 2026 (handle rasta.sikkim)",
    asOf: "2026-12-12",
    confirmed: true,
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
