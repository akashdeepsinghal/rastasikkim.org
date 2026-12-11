import { c, fact } from "@/content/copy";
import type { CopySection, PageCopy } from "@/content/pages";

// Drafts written with India's Digital Personal Data Protection Act, 2023 in mind.
// They need a lawyer's review before launch; the [TBC] markers block production until then.

export const privacy = {
  path: "/privacy",
  title: "Privacy notice",
  description: "How RASTA collects, uses and protects your personal data.",
  heading: "Privacy notice",
  intro:
    "This notice explains what personal data RASTA collects when you use this site or apply, why, and the rights you have over it.",
  review: "[TBC: legal review of this notice]",
  sections: [
    {
      heading: "Who is responsible for your data",
      paragraphs: [
        "[TBC: the legal entity that acts as data fiduciary, its address and registration details]",
      ],
    },
    {
      heading: "What we collect",
      items: [
        "Your account details: your email address, and your name if you sign in with Google.",
        "Your application answers, saved as you type so you can come back to them.",
        "Messages you send us through the contact form.",
        "Basic, privacy-respecting usage data about how pages perform.",
      ],
    },
    {
      heading: "Why we use it",
      items: [
        "To review your application and tell you the outcome.",
        "To reply to your messages and, if you ask, to call you back.",
        "To keep the site secure and working.",
      ],
      paragraphs: [
        "We process your data with your consent, which you give when you submit a form. We do not sell your data.",
      ],
    },
    {
      heading: "Who can see it",
      paragraphs: [
        "Only the RASTA team members who review applications can see your answers. Anything you mark as private, such as accessibility or living needs, is visible only to administrators.",
        "Service providers that host the site, store the data and send email process it on our behalf. [TBC: the list of processors and where data is stored]",
        "Nothing about you is public. If profiles become public in future, each field will need your explicit permission.",
      ],
    },
    {
      heading: "How long we keep it",
      paragraphs: ["[TBC: retention periods for applications, drafts and messages]"],
    },
    {
      heading: "Your rights",
      items: [
        "Ask for a summary of the personal data we hold about you.",
        "Ask us to correct, complete or update it.",
        "Ask us to erase it, and withdraw your consent at any time.",
        "Nominate someone to exercise these rights for you.",
        "Raise a grievance with us, and then with the Data Protection Board of India.",
      ],
    },
    {
      heading: "Contact and grievances",
      paragraphs: [c`Write to ${fact("contactEmail")}. [TBC: grievance officer name and contact]`],
    },
  ] satisfies CopySection[],
} satisfies PageCopy & Record<string, unknown>;

export const terms = {
  path: "/terms",
  title: "Terms of use",
  description: "The terms for using rastasikkim.org and applying to RASTA.",
  heading: "Terms of use",
  intro: "These terms cover your use of rastasikkim.org and the applications you send through it.",
  review: "[TBC: legal review of these terms]",
  sections: [
    {
      heading: "Using this site",
      paragraphs: [
        "Use the site lawfully and do not try to break, overload or misuse it, or to reach other people's data.",
      ],
    },
    {
      heading: "Your applications",
      paragraphs: [
        "Give accurate answers. Applying does not guarantee a place, and selection decisions are made by the RASTA team.",
        "You can edit an application until review starts, and ask us to delete it at any time.",
      ],
    },
    {
      heading: "What we publish",
      paragraphs: [
        "We describe Rey's facilities as Live, Being built or Planned, with the date each was last updated. Plans can change.",
      ],
    },
    {
      heading: "Who we are",
      paragraphs: [
        c`RASTA is run by ${fact("runBy")}. [TBC: legal entity, governing law and jurisdiction]`,
      ],
    },
  ] satisfies CopySection[],
} satisfies PageCopy & Record<string, unknown>;

export const accessibility = {
  path: "/accessibility",
  title: "Accessibility",
  description: "How rastasikkim.org aims to meet WCAG 2.2 AA, and how to report a problem.",
  heading: "Accessibility",
  intro:
    "RASTA wants everyone to be able to read this site and apply, and we build it to meet WCAG 2.2 level AA.",
  sections: [
    {
      heading: "What we do",
      items: [
        "Text and controls meet AA contrast, and every page works with a keyboard.",
        "Every form field has a label, and errors are tied to the field they belong to.",
        "Buttons and links are at least 44 pixels tall on phones.",
        "Nothing moves if you have asked your device to reduce motion.",
        "Every page is checked with automated accessibility tests before release.",
      ],
    },
    {
      heading: "Report a problem",
      paragraphs: [
        c`If something on this site does not work for you, write to ${fact("contactEmail")} and tell us the page and what happened. We will reply and fix it.`,
      ],
    },
  ] satisfies CopySection[],
} satisfies PageCopy & Record<string, unknown>;
