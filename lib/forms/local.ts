import { stringAt, type FormDefinition, type Option } from "@/lib/forms/engine";

// The application for founders and businesses in Sikkim (refocus brief, 12 Dec 2026):
// four short steps, about 10 minutes, written to read like a conversation. Nothing
// is asked that a founder who has only just started cannot answer.

const startedOptions: readonly Option[] = [
  { value: "not-yet", label: "I haven't started selling yet", short: "not started yet" },
  { value: "under-1", label: "Less than a year ago", short: "under a year" },
  { value: "1-3", label: "1 to 3 years ago", short: "1 to 3 years" },
  { value: "3-5", label: "3 to 5 years ago", short: "3 to 5 years" },
  { value: "over-5", label: "More than 5 years ago", short: "over 5 years" },
];

const teamSizeOptions: readonly Option[] = [
  { value: "1", label: "Just me" },
  { value: "2-5", label: "2 to 5 people" },
  { value: "6-10", label: "6 to 10 people" },
  { value: "11-25", label: "11 to 25 people" },
  { value: "over-25", label: "More than 25 people" },
];

const stageOptions: readonly Option[] = [
  { value: "idea", label: "Still an idea I'm working on", short: "Still an idea" },
  {
    value: "early",
    label: "Started, but sales aren't regular yet",
    short: "Started, sales irregular",
  },
  { value: "selling", label: "Selling regularly" },
  { value: "growing", label: "Growing, and ready to do more", short: "Growing" },
];

/** The five growth tracks, in the plain words founders use. Values match the track names. */
const helpOptions: readonly Option[] = [
  { value: "market-and-sales", label: "Market and sales", short: "Sales" },
  { value: "operations", label: "Operations" },
  { value: "finance-and-compliance", label: "Finance and compliance", short: "Finance" },
  { value: "people-and-leadership", label: "People and leadership", short: "People" },
  { value: "funding-readiness", label: "Funding readiness", short: "Funding" },
];

const commitOptions: readonly Option[] = [
  { value: "yes", label: "Yes" },
  { value: "not-sure", label: "I'm not sure yet" },
  { value: "no", label: "No" },
];

export const localForm: FormDefinition = {
  type: "local",
  title: "RASTA application",
  minutes: 10,
  steps: [
    {
      id: "you",
      title: "About you",
      intro: "Let's start with you, so we know who we're talking to.",
      fields: [
        { kind: "text", name: "fullName", label: "Your full name", autoComplete: "name" },
        {
          kind: "email",
          name: "email",
          label: "Your email",
          help: "We'll write to you here about your application.",
        },
        {
          kind: "tel",
          name: "phone",
          label: "Phone or WhatsApp number",
          help: "We may call or message you about your application.",
        },
        {
          kind: "text",
          name: "location",
          label: "Where are you based?",
          help: "Your town or village, and district.",
          autoComplete: "address-level2",
        },
        {
          kind: "url",
          name: "linkedin",
          label: "Your LinkedIn profile",
          placeholder: "linkedin.com/in/your-name",
          optional: true,
        },
      ],
    },
    {
      id: "business",
      title: "About your business",
      intro: "Now tell us about what you're building.",
      fields: [
        {
          kind: "text",
          name: "businessName",
          label: "What is your business or startup called?",
          autoComplete: "organization",
        },
        {
          kind: "url",
          name: "link",
          label: "Website or social media link",
          help: "An Instagram or Facebook page is fine. Leave it empty if you don't have one yet.",
          placeholder: "instagram.com/your-business",
          optional: true,
        },
        {
          kind: "longText",
          name: "building",
          label: "What are you building?",
          help: "What you sell or make, and who buys it.",
          words: 80,
        },
        { kind: "radio", name: "started", label: "When did you start?", options: startedOptions },
        {
          kind: "radio",
          name: "teamSize",
          label: "How many people work in the business, including you?",
          options: teamSizeOptions,
        },
        {
          kind: "radio",
          name: "stage",
          label: "Where is the business today?",
          options: stageOptions,
        },
      ],
    },
    {
      id: "help",
      title: "What do you need help with?",
      intro: "There are no right answers here. Tell us where things are hard.",
      fields: [
        {
          kind: "multi",
          name: "areas",
          label: "Which areas would you like help with?",
          help: "Choose any that apply.",
          options: helpOptions,
        },
        {
          kind: "longText",
          name: "challenge",
          label: "What is the biggest challenge your business is facing right now?",
          words: 100,
        },
        {
          kind: "longText",
          name: "goal",
          label: "What would you most like to achieve by the end of the programme?",
          words: 80,
        },
        {
          kind: "longText",
          name: "whyRasta",
          label: "Why would you like to be part of RASTA?",
          words: 80,
        },
      ],
    },
    {
      id: "commitment",
      title: "Commitment",
      intro:
        "RASTA works best when founders can show up every week, so we ask about time up front.",
      fields: [
        {
          kind: "radio",
          name: "hours",
          label: "Can you commit about four hours every week?",
          options: commitOptions,
        },
        {
          kind: "radio",
          name: "sessions",
          label: "Can you attend programme sessions and work on agreed growth milestones?",
          options: commitOptions,
        },
        {
          kind: "consent",
          name: "consent",
          label: "Consent",
          statement:
            "I agree to RASTA using my answers to review this application, as described in the privacy notice.",
          link: { href: "/privacy", label: "Read the privacy notice" },
        },
      ],
    },
  ],
  promote: (answers) => ({
    applicant_name: stringAt(answers, "you", "fullName"),
    organisation_name: stringAt(answers, "business", "businessName"),
    phone: stringAt(answers, "you", "phone"),
    cohort_id: null,
    consented: answers.commitment?.consent === true,
  }),
};
