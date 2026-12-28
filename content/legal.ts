import { c, fact } from "@/content/copy";
import type { CopySection, PageCopy } from "@/content/pages";

// Written with India's Digital Personal Data Protection Act, 2023 in mind, and reviewed
// in-house on 14 Dec 2026. A lawyer's reading is still worth having before relying on
// them in a dispute. Change `lastUpdated` (shown on the page) whenever the text changes.

export const privacy = {
  path: "/privacy",
  title: "Privacy notice",
  description: "How RASTA collects, uses and protects your personal data.",
  heading: "Privacy notice",
  intro:
    "This notice explains what personal data RASTA collects when you use this site or apply, why, and the rights you have over it.",
  lastUpdated: "2026-12-28",
  sections: [
    {
      heading: "Who is responsible for your data",
      paragraphs: [
        c`RASTA is a joint initiative of ${fact("initiativeOf")}. Together they act as the data fiduciary under the Digital Personal Data Protection Act, 2023: they decide why and how your personal data is used, and they are responsible for protecting it.`,
        "You can reach both of them through the contact details at the end of this notice.",
      ],
    },
    {
      heading: "What we collect",
      items: [
        "Your account details: your email address.",
        "If you have not signed in, a random session identifier kept in your browser, so your draft can save.",
        "Your application answers, saved as you type so you can come back to them.",
        "Messages you send us through the contact form.",
        "Basic, privacy-respecting usage data about how pages perform.",
      ],
    },
    {
      heading: "Why we use it",
      items: [
        "To review your application and tell you the outcome.",
        "To keep supporting you and your business after selection, as set out below.",
        "To reply to your messages and, if you ask, to call you back.",
        "To keep the site secure and working.",
      ],
      paragraphs: [
        "We process your data with your consent, which you give when you submit a form. We do not sell your data or use it for advertising.",
        "We may use AI tools to help us decide which applicants to contact first. People on the RASTA team make every decision.",
      ],
    },
    {
      heading: "Who can see it",
      paragraphs: [
        "Only the RASTA team members who review applications can see your answers. Anything you mark as private, such as accessibility or living needs, is visible only to administrators.",
        "RASTA administrators can also see a draft you have started, so they can help you finish it.",
        "Your data is held for the Gangtok District Administration and Sarvahitey, and no one else uses it for their own purposes. The service providers that host this site, store the data and send email handle it only on their behalf, on their instructions and to run this site.",
        "Nothing about you is public. If profiles become public in future, each field will need your explicit permission.",
      ],
    },
    {
      heading: "How long we keep it",
      paragraphs: [
        "Your application, any draft you started and your messages stay with the Gangtok District Administration and Sarvahitey after selection, whether or not you are selected. This lets the team keep supporting you and your business in the years ahead, including through future programmes.",
        "We keep your data only while RASTA is supporting founders. You can ask us to erase it sooner at any time, and we will, unless a law requires us to keep it.",
      ],
    },
    {
      heading: "Cookies and browser storage",
      paragraphs: [
        "This site uses cookies and browser storage to keep you signed in and to save your draft.",
        "It also uses Google Tag Manager to load analytics tools, such as Google Analytics, that set their own cookies. They tell us which pages people visit and how many people start and send an application, so we can improve the site. We never send them your answers, your name, your email address or your phone number.",
      ],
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
      paragraphs: [
        c`To use any of these rights or to raise a grievance, write to ${fact("contactEmail")} or call ${fact("contactPhone")}. We will acknowledge your request and tell you what we have done about it.`,
        "If we change this notice, we will update the date at the top of this page.",
      ],
    },
  ] satisfies CopySection[],
} satisfies PageCopy & Record<string, unknown>;

export const terms = {
  path: "/terms",
  title: "Terms of use",
  description: "The terms for using rastasikkim.org and applying to RASTA.",
  heading: "Terms of use",
  intro: "These terms cover your use of rastasikkim.org and the applications you send through it.",
  lastUpdated: "2026-12-14",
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
        "You can edit an application until you send it, and ask us to delete it at any time.",
      ],
    },
    {
      heading: "What we publish",
      paragraphs: [
        "We describe Rey's facilities as Live, Being built or Planned, with the date each was last updated. Plans can change.",
        "We work to keep this site accurate, but we cannot promise that everything on it is complete or current at all times.",
      ],
    },
    {
      heading: "Links to other sites",
      paragraphs: [
        "Links to other sites, such as Nomad Sikkim and Sarvahitey, are there for your information. We are not responsible for what those sites contain.",
      ],
    },
    {
      heading: "Our responsibility",
      paragraphs: [
        "We provide this site as it is. As far as the law allows, we are not liable for any loss that comes from using it, or from not being able to use it.",
      ],
    },
    {
      heading: "Changes to these terms",
      paragraphs: [
        "We may update these terms. The date at the top of this page shows when they last changed, and using the site after a change means you accept the new terms.",
      ],
    },
    {
      heading: "Who we are",
      paragraphs: [
        c`RASTA is a joint initiative of ${fact("initiativeOf")}, built by the team behind Nomad Sikkim. Sarvahitey is an NGO that has worked in India's remote communities since ${fact("sarvahiteySince")}.`,
      ],
    },
    {
      heading: "Law and disputes",
      paragraphs: [
        c`These terms are governed by the laws of India, and the courts at Gangtok, Sikkim have jurisdiction over any dispute about them. If you have a concern, write to ${fact("contactEmail")} first and we will try to resolve it with you.`,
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
