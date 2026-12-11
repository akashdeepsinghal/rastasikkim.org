// Site-wide navigation and footer structure (plan section D, with the footer
// changes agreed for Phase 1: no Startups, Jobs, newsletter or partner marks).
// Client components import this file, so it must not import content/facts at runtime.

import type { TextFactKey } from "@/content/facts";

export type InternalLink = { label: string; href: string };

/** An external link whose URL is a fact; it renders as a TBC marker until confirmed. */
export type ExternalLink = { label: string; urlFact: TextFactKey; external: true };

export type FooterLink = InternalLink | ExternalLink;

export const primaryNav: readonly InternalLink[] = [
  { label: "Local founders", href: "/local-founders" },
  { label: "Residency", href: "/residency" },
  { label: "Homestays", href: "/homestays" },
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

export type Door = "local" | "residency" | "host";

export const applyPaths: Record<Door, InternalLink> = {
  local: { label: "Apply as a local founder", href: "/apply/local" },
  residency: { label: "Apply for the residency", href: "/apply/residency" },
  host: { label: "Join as a host", href: "/apply/host" },
};

export const footerColumns: readonly { heading: string; links: readonly FooterLink[] }[] = [
  {
    heading: "Programmes",
    links: [
      { label: "For local founders", href: "/local-founders" },
      { label: "Founders' residency", href: "/residency" },
      { label: "For homestay owners", href: "/homestays" },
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
