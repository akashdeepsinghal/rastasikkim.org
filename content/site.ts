// Site-wide navigation and footer structure (plan section D). Two paths since
// 11 Dec 2026: founders from Sikkim and founders globally. Rey's homestay families
// are supporting points, not a path. Client components import this file, so it
// must not import content/facts at runtime.

import type { TextFactKey } from "@/content/facts";

export type InternalLink = { label: string; href: string };

/** An external link whose URL is a fact; it renders as a TBC marker until confirmed. */
export type ExternalLink = { label: string; urlFact: TextFactKey; external: true };

export type FooterLink = InternalLink | ExternalLink;

export const primaryNav: readonly InternalLink[] = [
  { label: "Founders from Sikkim", href: "/local-founders" },
  { label: "Founders globally", href: "/residency" },
  { label: "Community", href: "/community" },
  { label: "FAQ", href: "/faq" },
];

/** Shown in the mobile menu under the main links. */
export const secondaryNav: readonly InternalLink[] = [
  { label: "Rey village", href: "/rey" },
  { label: "About RASTA", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const applyLink: InternalLink = { label: "Apply", href: "/apply" };

/** The two paths. "local" is founders from Sikkim; "residency" is founders globally. */
export type Door = "local" | "residency";

export const doorNames: Record<Door, string> = {
  local: "Founders from Sikkim",
  residency: "Founders globally",
};

export const applyPaths: Record<Door, InternalLink> = {
  local: { label: "Apply as a founder from Sikkim", href: "/apply/local" },
  residency: { label: "Apply for the residency", href: "/apply/residency" },
};

export const footerColumns: readonly { heading: string; links: readonly FooterLink[] }[] = [
  {
    heading: "Programmes",
    links: [
      { label: "Founders from Sikkim", href: "/local-founders" },
      { label: "Founders globally", href: "/residency" },
      { label: "Apply", href: "/apply" },
      { label: "Application status", href: "/apply/status" },
    ],
  },
  {
    heading: "Ecosystem",
    links: [
      { label: "Community", href: "/community" },
      { label: "Rey village", href: "/rey" },
    ],
  },
  {
    heading: "Organisation",
    links: [
      { label: "About RASTA", href: "/about" },
      { label: "Nomad Sikkim", urlFact: "nomadSikkimUrl", external: true },
      { label: "Sarvahitey", urlFact: "sarvahiteyUrl", external: true },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Accessibility", href: "/accessibility" },
    ],
  },
];

export function isExternal(link: FooterLink): link is ExternalLink {
  return "external" in link;
}
