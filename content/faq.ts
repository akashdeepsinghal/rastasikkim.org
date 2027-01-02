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
        answer:
          "Founders from across India and the world, solo or with a team, who want to give time to local businesses and young people.",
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
        answer: c`Rey is ${fact("reyDistance")} by road. Write to ${fact("contactEmail")} and we will help you plan the journey.`,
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
          "Yes. Every answer saves as you go, in the browser you use, so you can close it and come back. No sign-in is needed. To move between a phone and a computer, sign in with your email on both before you start.",
      },
      {
        id: "apply-edit",
        question: "Can I change my answers after I submit?",
        answer: c`No. Once you send your application, its answers are locked, so the team reviews exactly what you sent. To correct something, write to ${fact("contactEmail")}.`,
      },
      {
        id: "apply-hear-back",
        question: "When will I hear back?",
        answer: c`Founders from Sikkim: results are announced on ${fact("resultsDate")}. ${fact("resultsMoved")} For the residency, the application status page shows where your application stands.`,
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

/**
 * The homepage questions (refocus brief, 12 Dec 2026): only about the programme for
 * founders and businesses in Sikkim. The /faq page keeps its groups above for now.
 */
export const homeFaq: readonly FaqItem[] = [
  {
    id: "who-can-apply",
    question: "Who can apply?",
    answer:
      "Founders of startups and businesses in Sikkim. RASTA is run with the District Administration, Gangtok, so this first cohort works mainly with businesses in and around Gangtok district.",
  },
  {
    id: "cost",
    question: "Do I need to pay anything?",
    answer: c`No. ${fact("programmeFee")}.`,
  },
  {
    id: "equity",
    question: "Does RASTA take equity?",
    answer: "No. RASTA takes no equity in your business.",
  },
  {
    id: "what-you-get",
    question: "What will I get from the programme?",
    answer: c`An assigned mentor, weekly workshops, one-to-one sessions with mentors and specialists, peer sessions with other founders, help from the ${count("desks")} support desks, and business connections through Market Connect.`,
  },
  {
    id: "mentors",
    question: "Are mentors assigned to each startup?",
    answer:
      "Yes. Every selected business gets an assigned mentor who can offer guidance, share experience and help you work through your challenges.",
  },
  {
    id: "time",
    question: "How much time do I need to commit?",
    answer: c`About ${fact("localCommitment")}, from ${fact("sikkimCohortDates")}. That covers programme sessions and work on the growth milestones agreed for your business.`,
  },
  {
    id: "sectors",
    question: "Is the programme only for technology startups?",
    answer:
      "No. RASTA is for businesses in any sector. The growth tracks cover customers, operations, money, people and funding, which every business deals with.",
  },
  {
    id: "established",
    question: "Can established small businesses apply?",
    answer:
      "Yes. The programme is built around the problems businesses actually face, whether you started last year or many years ago.",
  },
  {
    id: "funding",
    question: "Will RASTA provide funding?",
    answer: c`RASTA does not promise funding or investment. It helps you get ready for it, and introduces you to relevant lenders, government support and impact investors, including at ${fact("investorSummit")}.`,
  },
  {
    id: "start",
    question: "When does the programme start?",
    answer: c`The cohort begins on ${fact("cohortStartDate")} and runs until ${fact("summitDate")}. Applications close on ${fact("applicationDeadline")}.`,
  },
  {
    id: "results",
    question: "When will results be announced?",
    answer: c`Selection results will be announced on ${fact("resultsDate")}. ${fact("resultsMoved")}`,
  },
  {
    id: "summit",
    question: "What happens at the Impact Investors Summit?",
    answer: c`The summit closes the programme in ${fact("summitDate")}. It is a chance for founders to meet impact investors and talk about their businesses. RASTA cannot promise investment, but it will help you prepare.`,
  },
];
