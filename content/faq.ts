import { c, count, fact, listOf, type Copy } from "@/content/copy";

// FAQ grouped by path (plan section F, revised 11 Dec 2026). "To be announced." is an approved answer for
// costs, benefits, dates and terms (CLAUDE.md); other unknowns are [TBC] facts.

export type FaqItem = {
  /** Shareable anchor on /faq. */
  id: string;
  question: string;
  answer: Copy;
};

export type FaqGroup = { id: string; title: string; items: readonly FaqItem[] };

export const TO_BE_ANNOUNCED = "To be announced.";

export const faqGroups: readonly FaqGroup[] = [
  {
    id: "founders-from-sikkim",
    title: "Founders from Sikkim",
    items: [
      {
        id: "local-dates",
        question: "When does the cohort run, and when do applications close?",
        answer: c`The cohort runs ${fact("sikkimCohortDates")} and closes at ${fact("investorSummit")}. Applications close on ${fact("applicationDeadline")}.`,
      },
      {
        id: "local-cost",
        question: "What does it cost?",
        answer: TO_BE_ANNOUNCED,
      },
      {
        id: "local-time",
        question: "How much time does it take each week?",
        answer: c`Plan for ${fact("localCommitment")}.`,
      },
      {
        id: "local-who",
        question: "Who can apply?",
        answer: "Founders of startups, businesses and enterprises in Gangtok district.",
      },
      {
        id: "local-help",
        question: "What help do I get?",
        answer: c`A growth plan and help from ${count("desks")} support desks: ${listOf("desks")}.`,
      },
      {
        id: "local-call",
        question: "Can I talk to someone instead of filling in a form?",
        answer: c`Yes. Call ${fact("contactPhone")} or write to ${fact("contactEmail")}, and the team will help you.`,
      },
    ],
  },
  {
    id: "founders-globally",
    title: "Founders globally",
    items: [
      {
        id: "residency-dates",
        question: "When can I come, and for how long?",
        answer: c`${fact("residencyDates")}. There is no fixed cohort, so tell us when you would like to come and for how long.`,
      },
      {
        id: "residency-who",
        question: "Who should apply?",
        answer: c`${fact("eligibility")}. Founders who want to give time to local businesses and young people.`,
      },
      {
        id: "residency-funding",
        question: "Is there funding, a stipend or equity?",
        answer: TO_BE_ANNOUNCED,
      },
      {
        id: "residency-give",
        question: "What do I give in return?",
        answer: c`${fact("residencyCommitment")}.`,
      },
    ],
  },
  {
    id: "living-in-rey",
    title: "Living in Rey",
    items: [
      {
        id: "rey-stay",
        question: "Where do I stay, and what does it cost?",
        answer: c`${fact("residencyStay")}. Costs are to be announced.`,
      },
      {
        id: "rey-today",
        question: "What is in Rey today?",
        answer:
          "The Rey page lists every facility for living, working and community, each marked Live, Being built or Planned, with the date it was last updated.",
      },
      {
        id: "rey-travel",
        question: "How do I get there?",
        answer: c`${fact("travelRoutes")}.`,
      },
    ],
  },
  {
    id: "applying",
    title: "Applying",
    items: [
      {
        id: "apply-time",
        question: "How long does the application take?",
        answer: "About 10 minutes for founders from Sikkim and about 25 minutes for the residency.",
      },
      {
        id: "apply-save",
        question: "Can I save and come back later?",
        answer:
          "Yes. You sign in with your email or Google first, and every answer saves as you go.",
      },
      {
        id: "apply-edit",
        question: "Can I change my answers after I submit?",
        answer:
          "Yes, until review starts. The application status page shows where each application stands.",
      },
      {
        id: "apply-hear-back",
        question: "When will I hear back?",
        answer: c`${fact("decisionTimeline")}.`,
      },
    ],
  },
  {
    id: "international-founders",
    title: "International founders",
    items: [
      {
        id: "intl-apply",
        question: "Can I apply from outside India?",
        answer: "Yes. The residency is open to founders from across India and the world.",
      },
      {
        id: "intl-permit",
        question: "Do I need a permit to visit Sikkim?",
        answer: c`${fact("permitGuidance")}.`,
      },
      {
        id: "intl-sponsor",
        question: "Will RASTA arrange my visa or permit?",
        answer: TO_BE_ANNOUNCED,
      },
    ],
  },
];

const allItems = new Map(faqGroups.flatMap((g) => g.items).map((item) => [item.id, item]));

/** The six questions on the homepage, three per path. */
export const homeFaqIds = [
  "local-dates",
  "local-cost",
  "local-time",
  "residency-dates",
  "rey-stay",
  "intl-apply",
] as const;

export const homeFaq: readonly FaqItem[] = homeFaqIds.map((id) => {
  const item = allItems.get(id);
  if (!item) throw new Error(`Homepage FAQ id not found: ${id}`);
  return item;
});
