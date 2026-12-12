import { stringAt, type FormDefinition } from "@/lib/forms/engine";
import {
  deskOptions,
  heardFromOptions,
  sectorOptions,
  yesMaybeNo,
  yesNo,
} from "@/lib/forms/options";

// The residency application (plan section G): seven steps, about 25 minutes.
// Nothing is required that a pre-revenue founder cannot answer. Collected after
// selection, not here: photos, cap table, ID and permits, arrival dates, bank
// details, emergency contact and the participation agreement.

export const residencyForm: FormDefinition = {
  type: "residency",
  title: "Residency application",
  minutes: 25,
  steps: [
    {
      id: "founders",
      title: "Founders",
      intro: "Tell us about you, and the people you build with.",
      fields: [
        { kind: "text", name: "fullName", label: "Your full name", autoComplete: "name" },
        {
          kind: "text",
          name: "city",
          label: "Which city do you live in now?",
          autoComplete: "address-level2",
        },
        { kind: "country", name: "country", label: "Which country?" },
        {
          kind: "url",
          name: "linkedin",
          label: "Your LinkedIn profile",
          placeholder: "linkedin.com/in/your-name",
        },
        {
          kind: "longText",
          name: "background",
          label: "Your background in two or three lines",
          words: 60,
        },
        {
          kind: "longText",
          name: "builtSomething",
          label: "Something impressive you have built or done",
          help: "Anything counts: a product, a team, a project, a hard problem you solved.",
          words: 80,
          optional: true,
        },
        {
          kind: "cofounders",
          name: "cofounders",
          label: "Co-founders",
          help: "Add up to four. We will ask each of them for a short profile later.",
          max: 4,
          optional: true,
        },
        {
          kind: "longText",
          name: "whoBuilds",
          label: "Who builds the product? Is any of it done by people who are not founders?",
          words: 60,
        },
      ],
    },
    {
      id: "startup",
      title: "Startup",
      intro: "What you are building, and for whom.",
      fields: [
        { kind: "text", name: "startupName", label: "Startup name", autoComplete: "organization" },
        {
          kind: "text",
          name: "oneLiner",
          label: "What you are building, in 50 characters",
          help: "For example: Booking software for mountain homestays.",
          maxLength: 50,
          counter: true,
        },
        {
          kind: "longText",
          name: "description",
          label: "Describe the product and who it is for",
          words: 150,
        },
        { kind: "url", name: "website", label: "Website", optional: true },
        { kind: "url", name: "productLink", label: "Product link", optional: true },
        { kind: "url", name: "demoVideo", label: "Demo video", optional: true },
        { kind: "select", name: "sector", label: "Sector", options: sectorOptions },
        {
          kind: "text",
          name: "sectorOther",
          label: "Which sector?",
          showWhen: { field: "sector", is: ["other"] },
        },
        { kind: "radio", name: "entity", label: "Have you formed a legal entity?", options: yesNo },
        {
          kind: "country",
          name: "entityCountry",
          label: "Where is it registered?",
          showWhen: { field: "entity", is: ["yes"] },
        },
      ],
    },
    {
      id: "progress",
      title: "Progress",
      intro: "Early founders are welcome. Answer with where you are today.",
      fields: [
        {
          kind: "radio",
          name: "stage",
          label: "Stage",
          options: [
            { value: "idea", label: "Idea" },
            { value: "prototype", label: "Prototype" },
            { value: "launched", label: "Launched" },
            { value: "revenue", label: "Earning revenue" },
          ],
        },
        {
          kind: "longText",
          name: "timeOnIt",
          label: "How long have you worked on it, and how much of that full-time?",
          words: 60,
        },
        {
          kind: "longText",
          name: "traction",
          label: "Users, customers or revenue so far",
          words: 80,
          optional: true,
        },
        {
          kind: "select",
          name: "funding",
          label: "Funding raised so far",
          help: "This is context only. It is never used to turn anyone away.",
          options: [
            { value: "none", label: "None yet" },
            { value: "friends-family", label: "Friends and family" },
            { value: "grants", label: "Grants" },
            { value: "angel", label: "Angel" },
            { value: "pre-seed", label: "Pre-seed" },
            { value: "seed", label: "Seed" },
            { value: "series-a-plus", label: "Series A or later" },
          ],
          optional: true,
        },
        {
          kind: "text",
          name: "fundingAmount",
          label: "Roughly how much, in any currency?",
          optional: true,
          showWhen: {
            field: "funding",
            is: ["friends-family", "grants", "angel", "pre-seed", "seed", "series-a-plus"],
          },
        },
      ],
    },
    {
      id: "vision",
      title: "Vision",
      fields: [
        {
          kind: "longText",
          name: "whyProblem",
          label: "Why this problem? How do you know people need it?",
          words: 150,
        },
        {
          kind: "longText",
          name: "fiveYears",
          label: "Where could this company be in five years?",
          words: 100,
        },
      ],
    },
    {
      id: "why",
      title: "Why RASTA",
      intro: "The residency is a two-way exchange: what you want, and what you give.",
      fields: [
        {
          kind: "longText",
          name: "whyRey",
          label: "Why build from Rey and Sikkim, and why now?",
          words: 120,
        },
        {
          kind: "multi",
          name: "wantFromCommunity",
          label: "What do you want from the community?",
          help: "Choose any that apply.",
          options: [
            { value: "peers", label: "Other founders" },
            { value: "mentors", label: "Mentors" },
            { value: "focus", label: "Focus" },
            { value: "customers", label: "Customers" },
            { value: "investors", label: "Investors" },
            { value: "talent", label: "Talent" },
          ],
        },
        {
          kind: "text",
          name: "wantOther",
          label: "Anything else you want from the community?",
          optional: true,
        },
        {
          kind: "multi",
          name: "desks",
          label: "Which support desk could you help local businesses with?",
          help: "Choose any that fit your skills.",
          options: deskOptions,
        },
        {
          kind: "longText",
          name: "contribution",
          label: "How would you contribute to the local ecosystem?",
          words: 100,
        },
        {
          kind: "radio",
          name: "interns",
          label: "Would you be open to taking local interns?",
          options: yesMaybeNo,
        },
      ],
    },
    {
      id: "logistics",
      title: "Logistics",
      fields: [
        {
          kind: "cohort",
          name: "cohortId",
          label: "Which cohort would you like to join?",
          cohorts: "open",
        },
        {
          kind: "text",
          name: "when",
          label: "When could you come to Rey?",
          help: "Cohort dates are not set yet. A month or a season is enough.",
          cohorts: "none",
        },
        {
          kind: "number",
          name: "weeks",
          label: "How many weeks could you stay?",
          min: 1,
          max: 52,
          unit: "weeks",
        },
        {
          kind: "number",
          name: "people",
          label: "How many people would come, including you?",
          help: "Founders and any team members who would stay in Rey.",
          min: 1,
          max: 20,
        },
        {
          kind: "longText",
          name: "needs",
          label: "Any accessibility or living needs we should know about",
          help: "Private: only the admins reviewing applications can see this.",
          words: 60,
          optional: true,
          private: true,
        },
        {
          kind: "longText",
          name: "otherPrograms",
          label: "Other accelerators or incubators, past or committed",
          words: 60,
          optional: true,
        },
      ],
    },
    {
      id: "final",
      title: "Final",
      fields: [
        {
          kind: "url",
          name: "video",
          label: "A one-minute founder video",
          help: "Strongly encouraged. A YouTube (unlisted), Loom or Drive link is fine.",
          optional: true,
        },
        {
          kind: "select",
          name: "heardFrom",
          label: "How did you hear about RASTA?",
          options: heardFromOptions,
        },
        {
          kind: "text",
          name: "referredBy",
          label: "Did someone refer you? Who?",
          help: "We like to thank the people who send founders our way.",
          optional: true,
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
    applicant_name: stringAt(answers, "founders", "fullName"),
    organisation_name: stringAt(answers, "startup", "startupName"),
    phone: null,
    cohort_id: stringAt(answers, "logistics", "cohortId"),
    consented: answers.final?.consent === true,
  }),
};
