import { c, count, fact, type Copy, type Cta } from "@/content/copy";
import type { TextFactKey } from "@/content/facts";
import { photos, type PhotoRef } from "@/content/photos";
import { applyCta, sectionIds } from "@/content/site";

// Homepage copy (refocus brief, 12 Dec 2026): one programme, for founders and
// businesses in Sikkim, and one application. Rey is one section of the story.
// Facts come from content/facts.ts and render as [TBC] until confirmed.

export type Logo = { src: string; alt: string; width: number; height: number };

/** The Government of Sikkim emblem, supplied by the team on 12 Dec 2026. */
export const governmentOfSikkimLogo: Logo = {
  src: "/logos/government-of-sikkim.png",
  alt: "Government of Sikkim",
  width: 276,
  height: 288,
};

/** Sarvahitey's logo, supplied by the team on 12 Dec 2026. */
export const sarvahiteyLogo: Logo = {
  src: "/logos/sarvahitey.png",
  alt: "Sarvahitey",
  width: 164,
  height: 148,
};

/** Sikkim Inspires' logo, supplied by the team on 12 Dec 2026 (resized to 3x display size). */
export const sikkimInspiresLogo: Logo = {
  src: "/logos/sikkim-inspires.png",
  alt: "Sikkim Inspires",
  width: 234,
  height: 240,
};

/** Nomad Sikkim's logo, supplied by the team on 12 Dec 2026 (resized to 3x display size). */
export const nomadSikkimLogo: Logo = {
  src: "/logos/nomad-sikkim.png",
  alt: "Nomad Sikkim",
  width: 240,
  height: 240,
};

export const hero = {
  /** Government of Sikkim emblem with "A joint initiative of ..." (team request, 12 Dec 2026). */
  initiative: {
    lead: "A joint initiative of",
    fact: "initiativeOf",
    logo: governmentOfSikkimLogo,
  } satisfies { lead: string; fact: TextFactKey; logo: Logo },
  eyebrow: ["Gangtok, Sikkim", "January to March 2027"],
  headline: "Sikkim is a place to build.",
  supporting: [
    "Building a business is hard enough. You shouldn't have to figure everything out alone.",
    "RASTA brings Sikkim's founders together with mentors, practical support and a community that helps businesses move forward.",
  ],
  primary: applyCta satisfies Cta,
  secondary: { label: "Explore the Programme", href: `#${sectionIds.programme}` } satisfies Cta,
  promises: ["programmeFee", "equity", "localCommitment"] satisfies TextFactKey[],
  deadline: c`Applications close: ${fact("applicationDeadline")}`,
  photo: photos.chaiPeCharcha satisfies PhotoRef,
  caption: "Chai pe Charcha with the District Collector of Gangtok.",
};

export const founders = {
  headline: "By founders, for founders.",
  paragraphs: [
    "Every founder has a different challenge.",
    "For some, it's finding customers. For others, it's pricing, managing money, building a team or figuring out what comes next.",
    "RASTA brings people, experience and practical support around those challenges.",
  ],
  pullQuote: "Less theory. More conversations, real work and progress.",
  closing: "The programme is built around the problems businesses actually face.",
  photo: photos.coffeeMeetup satisfies PhotoRef,
};

/**
 * The state mission RASTA is aligned with (team request, 14 Dec 2026). The alignment is
 * the proposal's claim (stateVision); the government articles describe the mission only.
 */
export const oneFamily = {
  eyebrow: "Aligned with the state's mission",
  headline: "One Family, One Entrepreneur.",
  paragraphs: [
    c`RASTA is aligned with ${fact("stateVision")}, which aims for ${fact("oneFamilyAim")}.`,
    "Starting a business is the first step. RASTA helps with what comes next: finding customers, managing money, building a team and growing a business that lasts.",
  ] satisfies Copy[],
  newsLabel: "The mission in Government of Sikkim news",
  news: [
    {
      label: "MSME awareness programme at Duga, Pakyong (April 2026)",
      urlFact: "oneFamilyNewsDugaUrl",
    },
    {
      label: "Empowering young minds through MSME schemes (March 2025)",
      urlFact: "oneFamilyNewsRhenockUrl",
    },
  ] satisfies { label: string; urlFact: TextFactKey }[],
};

export type ProgrammeItem = { title: string; text: Copy };

export const programme = {
  eyebrow: "The programme",
  headline: "A team behind your business.",
  intro: c`What selected founders get, from ${fact("sikkimCohortDates")}.`,
  items: [
    {
      title: "Mentors assigned to each startup",
      text: "Every selected business gets an assigned mentor who can offer guidance, share experience and help you work through your challenges.",
    },
    {
      title: "Practical workshops",
      text: "Weekly workshops on the everyday work of running a business.",
    },
    {
      title: "One-to-one sessions",
      text: "Focused sessions with mentors and relevant specialists, on your business and your questions.",
    },
    {
      title: "Peer sessions",
      text: "Regular conversations with other founders, where you learn from each other's journeys.",
    },
    {
      title: "Specialist support",
      text: c`Access to the ${count("desks")} RASTA support desks, from legal and compliance to HR and interns.`,
    },
    {
      title: "Business connections",
      text: "Market Connect, introductions to relevant buyers, government support you may qualify for, lenders, and the chance to meet impact investors.",
    },
  ] satisfies ProgrammeItem[],
  more: { label: "Read the programme in full", href: "/local-founders" } satisfies Cta,
};

export type Track = {
  /** Must match an item in facts.tracks. */
  name: string;
  summary: string;
  challenges: readonly string[];
};

export const tracks = {
  eyebrow: "Five growth tracks",
  headline: "Every business has a different climb.",
  intro:
    "RASTA looks at every business across five growth tracks. Together they show where your business is strong and where it needs help.",
  challengesLabel: "Challenges we work on",
  items: [
    {
      name: "Market and sales",
      summary: "Finding customers, reaching them and turning interest into steady sales.",
      challenges: [
        "Not enough customers",
        "Unsure who to sell to",
        "Sales that depend on word of mouth",
        "Prices that leave little profit",
      ],
    },
    {
      name: "Operations",
      summary: "Running the day-to-day well: suppliers, stock, quality and delivery.",
      challenges: [
        "Supplies that run out or arrive late",
        "Quality that changes from batch to batch",
        "Every decision waiting on the founder",
        "No simple system for orders and stock",
      ],
    },
    {
      name: "Finance and compliance",
      summary: "Knowing your numbers, and staying on the right side of the rules.",
      challenges: [
        "Personal and business money mixed together",
        "No regular bookkeeping",
        "Unsure which registrations and licences you need",
        "Questions about tax and GST",
      ],
    },
    {
      name: "People and owner capacity",
      summary: "Building a team, and growing as the person who runs the business.",
      challenges: [
        "Hiring your first person",
        "Training and keeping good people",
        "Doing everything yourself",
        "Speaking with confidence to customers and partners",
      ],
    },
    {
      name: "Funding readiness",
      summary: "Getting ready to borrow or raise money, when the time is right.",
      challenges: [
        "Not knowing what lenders or investors look for",
        "No records to show how the business is doing",
        "Unsure how much money you need, and for what",
        "Preparing to pitch",
      ],
    },
  ] satisfies Track[],
  stagesHeading: "Six stages of the climb",
  stagesIntro:
    "Every business sits somewhere on this climb. Each one has its own growth plan and works towards a few focus milestones at a time.",
};

export const desks = {
  eyebrow: c`${count("desks")} support desks`,
  headline: "The right help, when you need it.",
  intro:
    "Each desk is a team that works with you on one part of the business. Your growth plan decides which desks you work with, and when.",
  /** One line per desk, keyed by the names in facts.desks. */
  details: {
    "Legal and compliance":
      "Registrations, licences, contracts and the paperwork a business needs to stay legal.",
    "Marketing and content":
      "Your brand, your story, and the photos and posts that bring customers to you.",
    "Mentorship and market connect":
      "Your assigned mentor, and introductions to buyers and new markets.",
    Technology:
      "The right tools for your business, from online payments and listings to simple software.",
    Finance: "Bookkeeping, pricing, cash flow, and getting ready to borrow or raise money.",
    "Soft skills":
      "Communication, negotiation and pitching, with customers, partners and your team.",
    "HR and interns": "Hiring and managing people, and finding interns who can take on real work.",
  } satisfies Record<string, string>,
};

export type Milestone = {
  date: TextFactKey;
  label: string;
  detail?: Copy;
  /** For a milestone that opens a period: the fact that dates its end, so it shows as "Now" until then. */
  until?: TextFactKey;
  /** For a milestone dated only by month: the fact that dates its first day. */
  from?: TextFactKey;
  /** One day in a month, not named yet: shows as "Next", never "Now" for the whole month. */
  dayToBeNamed?: boolean;
};

export const timeline = {
  eyebrow: "Timeline",
  headline: "The road ahead.",
  milestones: [
    { date: "applicationsOpenDate", label: "Applications open", until: "applicationDeadline" },
    { date: "applicationDeadline", label: "Applications close" },
    {
      date: "resultsDate",
      label: "Selection results announced",
      detail: c`${fact("resultsMoved")}`,
    },
    { date: "cohortStartDate", label: "Cohort begins" },
    {
      date: "sikkimCohortDates",
      from: "cohortStartDate",
      label: "Acceleration programme",
      detail: c`Mentors, workshops, desk sessions and peer sessions, about ${fact("localCommitment")}.`,
    },
    { date: "summitDate", label: "Impact Investors Summit", dayToBeNamed: true },
  ] satisfies Milestone[],
};

export const motion = {
  headline: "Already in motion.",
  paragraphs: [
    "We didn't want to build a programme based on assumptions.",
    "So we started by meeting founders, listening and understanding what the local ecosystem actually needs.",
  ],
  activities: [
    { name: "Entrepreneurs Coffee Meetup", detail: "At Sikkim Coffee." },
    { name: "A year-end Adda Evening", detail: "An informal gathering of Gangtok entrepreneurs." },
    {
      name: "Chai pe Charcha",
      detail: "A conversation about startups with the District Collector of Gangtok.",
    },
  ],
  highlight: { fact: "foundersMet", label: "spoken to" } satisfies {
    fact: TextFactKey;
    label: string;
  },
  /** The Chai pe Charcha photo leads the hero, so this section shows another meetup. */
  photo: photos.foundersMeetup satisfies PhotoRef,
  caption: "Founders at a RASTA meetup in Gangtok.",
};

export type Stop = { place: Copy; when: Copy; photo: PhotoRef };

export const story = {
  eyebrow: "From the creators of Nomad Sikkim",
  headline: "We've built something here before.",
  paragraphs: [
    "RASTA is built by the team behind Nomad Sikkim.",
    c`On ${fact("yaktenDate")}, Yakten became ${fact("yaktenTitle")}. What started with ${fact("yaktenLaunchFamilies")} homestay families grew into a community that welcomed travellers from around the world.`,
    "Along the way, something interesting happened. Guests began helping local businesses, sharing their skills and mentoring entrepreneurs.",
    "RASTA builds on that experience. We are bringing the same spirit of exchange into a structured programme that helps Sikkim's businesses grow.",
  ] satisfies Copy[],
  stops: [
    { place: c`${fact("yaktenPlace")}`, when: c`${fact("yaktenDate")}`, photo: photos.yaktenDidis },
    {
      place: c`${fact("gumpadaraPlace")}`,
      when: c`${fact("gumpadaraDate")}`,
      photo: photos.gumpadaraFamilies,
    },
    { place: "Rey, Gangtok", when: "Current chapter", photo: photos.reyFields },
  ] satisfies Stop[],
  figures: [
    { fact: "yaktenTravellers", label: "travellers hosted" },
    { fact: "yaktenNationalities", label: "nationalities" },
    { fact: "yaktenNights", label: "guest nights" },
    { fact: "yaktenFamilies", label: "homestay families" },
    { fact: "businessesMentored", label: "local businesses mentored" },
  ] satisfies { fact: TextFactKey; label: string }[],
  figuresSource: "Figures from Nomad Sikkim's records, July 2025 to November 2026.",
  award: c`Nomad Sikkim won ${fact("nomadSikkimAward")}.`,
  link: { label: "Visit Nomad Sikkim" },
};

/** The same stops as /about shows them (its copy is unchanged since 11 Dec 2026). */
export const aboutStoryStops: readonly Stop[] = [
  ...story.stops.slice(0, 2),
  { place: "Rey, Gangtok", when: "Now", photo: photos.reyFields },
];

export type Facility = { name: string; status: TextFactKey };
export type ReyDimension = { title: string; text: string; facilities: readonly Facility[] };

export const rey = {
  eyebrow: "Rey village",
  headline: "And then there's Rey.",
  paragraphs: [
    c`A little outside Gangtok, Rey is ${fact("reyCommunity")} with a bigger ambition.`,
    c`We are building it as ${fact("reyTitle")}, a place where entrepreneurship, community and local opportunity come together.`,
    "The vision is simple: bring founders closer to the people and places where their ideas can create value. A village where people build companies, share knowledge, support local businesses and become part of the community.",
  ] satisfies Copy[],
  dimensions: [
    {
      title: "A place to live",
      text: "Local homestays, and the experience of living in a Sikkim village.",
      facilities: [{ name: "Homestays", status: "facilityHomestays" }],
    },
    {
      title: "A place to work",
      text: "A growing workspace and community infrastructure.",
      facilities: [
        { name: "Coworking space", status: "facilityCoworking" },
        { name: "Internet", status: "facilityInternet" },
      ],
    },
    {
      title: "A place to contribute",
      text: "Connections between founders, local entrepreneurs, families and young people.",
      facilities: [{ name: "Music library", status: "facilityMusicLibrary" }],
    },
  ] satisfies ReyDimension[],
  photos: [photos.reyMonastery, photos.reyStream] satisfies PhotoRef[],
  /** Nomad Sikkim's story of Rey: informational, never an application. */
  more: { label: "Discover Rey", urlFact: "nomadSikkimReyUrl" } satisfies {
    label: string;
    urlFact: TextFactKey;
  },
};

export type PartnerGroup = {
  name: string;
  role: Copy;
  link?: { label: string; urlFact: TextFactKey };
  logo?: Logo;
};

/** The organisations behind RASTA. Team members will get their own section once confirmed. */
export const partners = {
  eyebrow: "Partners",
  headline: "The partners behind RASTA.",
  intro: c`RASTA is run by ${fact("runBy")}, and built by the team behind Nomad Sikkim.`,
  groups: [
    {
      name: "District Administration, Gangtok",
      role: c`Under the guidance of District Collector ${fact("districtCollector")} and the District Administration team.`,
      link: { label: "Visit the District Administration", urlFact: "districtAdministrationUrl" },
      logo: governmentOfSikkimLogo,
    },
    {
      name: "Sarvahitey",
      role: c`An NGO creating impact in India's remote communities since ${fact("sarvahiteySince")}.`,
      link: { label: "Visit Sarvahitey", urlFact: "sarvahiteyUrl" },
      logo: sarvahiteyLogo,
    },
    {
      // Added at the team's request, 12 Dec 2026. Described from sikkiminspires.in;
      // its role in RASTA is not stated until the team confirms one.
      name: "Sikkim Inspires",
      role: "An initiative of the Government of Sikkim's Tourism and Civil Aviation Department that builds skills and entrepreneurship among women and youth.",
      link: { label: "Visit Sikkim Inspires", urlFact: "sikkimInspiresUrl" },
      logo: sikkimInspiresLogo,
    },
    {
      name: "The Nomad Sikkim team",
      role: c`Made Yakten ${fact("yaktenTitle")}, took the idea to Gumpadara, and now builds RASTA and Rey.`,
      link: { label: "Visit Nomad Sikkim", urlFact: "nomadSikkimUrl" },
      logo: nomadSikkimLogo,
    },
  ] satisfies PartnerGroup[],
};

export const questions = {
  headline: "Good questions. Straight answers.",
  more: { label: "Still have a question? Call or write to us", href: "/contact" } satisfies Cta,
};

export const finalCta = {
  heading: "Let's build something.",
  text: "If you're building a business in Sikkim and could use the right people around you, we'd like to hear from you.",
  deadline: c`Applications close on ${fact("applicationDeadline")}.`,
  reassurance: c`${fact("programmeFee")}. ${fact("equity")}.`,
};
