import { c, count, fact, listOf, type Copy } from "@/content/copy";

// FAQ grouped by door (plan section F). "To be announced." is an approved answer for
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
    id: "local-founders",
    title: "Local founders",
    items: [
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
        answer:
          "Yes. Every step of the local founder application has a Request a call option, and the team will call you back.",
      },
    ],
  },
  {
    id: "residency",
    title: "Residency",
    items: [
      {
        id: "residency-who",
        question: "Who should apply?",
        answer: c`${fact("eligibility")}. Founders who want to give time to local businesses and young people.`,
      },
      {
        id: "residency-length",
        question: "How long is the residency?",
        answer: c`${fact("residencyLength")}.`,
      },
      {
        id: "residency-dates",
        question: "When does the next cohort start?",
        answer: c`${fact("cohortDates")}.`,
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
        answer: TO_BE_ANNOUNCED,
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
    id: "homestay-owners",
    title: "Homestay owners",
    items: [
      {
        id: "host-training",
        question: "What does the training involve?",
        answer:
          "Hospitality, hygiene, online listings, pricing and guest experience. The team visits each family to plan the training with them.",
      },
      {
        id: "host-guests",
        question: "Who are the guests?",
        answer:
          "Founders from across India and the world who come to live and work in Rey during the residency.",
      },
      {
        id: "host-commitment",
        question: "What does my family commit to?",
        answer: c`${fact("hostCommitment")}.`,
      },
      {
        id: "host-cost",
        question: "Do we pay anything?",
        answer: TO_BE_ANNOUNCED,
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
        answer:
          "About 10 minutes for local founders, about 25 minutes for the residency and about 3 minutes for homestay owners.",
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

/** The six questions on the homepage, two per door (plan section E, section 9). */
export const homeFaqIds = [
  "local-cost",
  "local-time",
  "rey-stay",
  "intl-apply",
  "host-training",
  "host-guests",
] as const;

export const homeFaq: readonly FaqItem[] = homeFaqIds.map((id) => {
  const item = allItems.get(id);
  if (!item) throw new Error(`Homepage FAQ id not found: ${id}`);
  return item;
});
