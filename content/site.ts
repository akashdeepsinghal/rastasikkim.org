// Site-wide navigation and footer structure. Since 12 Dec 2026 the homepage, header
// and footer present one programme, for founders and businesses in Sikkim, and one
// application. Rey is a section of the story, not a second programme. Client
// components import this file, so it must not import content/facts at runtime.

import type { TextFactKey } from "@/content/facts";

export type InternalLink = { label: string; href: string };

/** An external link whose URL is a fact; it renders as a TBC marker until confirmed. */
export type ExternalLink = { label: string; urlFact: TextFactKey; external: true };

export type FooterLink = InternalLink | ExternalLink;

/** Homepage sections, by anchor id. Shared by the nav, the footer and the sections themselves. */
export const sectionIds = {
  oneFamily: "one-family-one-entrepreneur",
  programme: "programme",
  tracks: "growth-tracks",
  desks: "support-desks",
  timeline: "timeline",
  story: "our-story",
  rey: "rey",
  partners: "partners",
  faq: "faq",
} as const;

const onHome = (id: string) => `/#${id}`;

export const primaryNav: readonly InternalLink[] = [
  { label: "The Programme", href: onHome(sectionIds.programme) },
  { label: "Growth Tracks", href: onHome(sectionIds.tracks) },
  { label: "Our Story", href: onHome(sectionIds.story) },
  { label: "Rey Village", href: onHome(sectionIds.rey) },
  { label: "Partners", href: onHome(sectionIds.partners) },
  { label: "FAQ", href: onHome(sectionIds.faq) },
];

/** Shown in the mobile menu under the main links. */
export const secondaryNav: readonly InternalLink[] = [
  { label: "Programme details", href: "/local-founders" },
  { label: "Application status", href: "/apply/status" },
  { label: "Contact", href: "/contact" },
];

/** The one application. Every Apply button on the site leads here. */
export const APPLY_HREF = "/apply";

export const applyLink: InternalLink = { label: "Apply", href: APPLY_HREF };
export const applyCta: InternalLink = { label: "Apply to RASTA", href: APPLY_HREF };

/**
 * The two paths the other pages still describe (11 Dec 2026). The homepage and the
 * header no longer offer them; the pages themselves are unchanged for now.
 * "local" is founders from Sikkim; "residency" is founders globally.
 */
export type Door = "local" | "residency";

export const doorNames: Record<Door, string> = {
  local: "Founders from Sikkim",
  residency: "Founders globally",
};

export const applyPaths: Record<Door, InternalLink> = {
  local: { label: "Apply as a founder from Sikkim", href: APPLY_HREF },
  residency: { label: "Apply for the residency", href: "/apply/residency" },
};

/** The RASTA logo, supplied by the team on 12 Dec 2026 (600 x 120, 3x its header height). */
export const rastaLogo = {
  src: "/logos/rasta.jpg",
  alt: "RASTA",
  width: 600,
  height: 120,
} as const;

export type SocialLink = { label: string; urlFact: TextFactKey; icon: "linkedin" | "instagram" };

/** RASTA's own accounts, shown as icons in the footer and listed as sameAs in JSON-LD. */
export const socialLinks: readonly SocialLink[] = [
  { label: "LinkedIn", urlFact: "linkedinUrl", icon: "linkedin" },
  { label: "Instagram", urlFact: "instagramUrl", icon: "instagram" },
];

export const footerTagline = "Reach. Advise. Support. Train. Accelerate.";
export const footerPlace = "Gangtok, Sikkim, India.";

export const footerColumns: readonly { heading: string; links: readonly FooterLink[] }[] = [
  {
    heading: "RASTA",
    links: [
      { label: "Programme", href: onHome(sectionIds.programme) },
      { label: "Growth Tracks", href: onHome(sectionIds.tracks) },
      { label: "Our Story", href: onHome(sectionIds.story) },
      { label: "Rey Village", href: onHome(sectionIds.rey) },
      { label: "Partners", href: onHome(sectionIds.partners) },
      { label: "FAQ", href: onHome(sectionIds.faq) },
    ],
  },
  {
    heading: "Apply",
    links: [
      applyLink,
      { label: "Application status", href: "/apply/status" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    heading: "Elsewhere",
    links: [
      { label: "Nomad Sikkim", urlFact: "nomadSikkimUrl", external: true },
      { label: "Sarvahitey", urlFact: "sarvahiteyUrl", external: true },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

export function isExternal(link: FooterLink): link is ExternalLink {
  return "external" in link;
}
