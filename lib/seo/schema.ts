import "server-only";

import type { Copy } from "@/content/copy";
import { factText, factUrl, isTbc, type TextFactKey } from "@/content/facts";
import type { FaqItem } from "@/content/faq";
import { breadcrumbTrail } from "@/content/routes";
import { rastaLogo, socialLinks } from "@/content/site";
import { copyText } from "@/lib/copy";
import { absoluteUrl, siteUrl } from "@/lib/seo/site";

// Structured data (CLAUDE.md, SEO and AEO). Only confirmed facts go in: an
// unconfirmed value is left out, never written as a placeholder.

type Schema = Record<string, unknown>;

function confirmed(key: TextFactKey): string | undefined {
  const value = factText(key);
  return isTbc(value) ? undefined : value;
}

/** Copy as plain text, or undefined while it contains an unconfirmed fact. */
export function confirmedText(copy: Copy): string | undefined {
  const text = copyText(copy);
  return isTbc(text) ? undefined : text;
}

export const ORGANIZATION_DESCRIPTION =
  "RASTA is a founder-first business acceleration programme for entrepreneurs and businesses in Sikkim, from the creators of Nomad Sikkim. It connects local founders with experienced mentors, practical workshops, one-to-one guidance, specialist support desks, peer learning and business opportunities.";

export function organizationSchema(): Schema {
  const runBy = confirmed("runBy");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "RASTA",
    alternateName: confirmed("rastaExpansion"),
    url: absoluteUrl("/"),
    logo: absoluteUrl(rastaLogo.src),
    description: ORGANIZATION_DESCRIPTION,
    email: confirmed("contactEmail"),
    telephone: confirmed("contactPhone"),
    areaServed: { "@type": "AdministrativeArea", name: "Sikkim, India" },
    sameAs: socialLinks.flatMap((link) => factUrl(link.urlFact) ?? []),
    parentOrganization: runBy
      ? { "@type": "Organization", name: "Sarvahitey", url: factUrl("sarvahiteyUrl") ?? undefined }
      : undefined,
  };
}

export function websiteSchema(): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: "RASTA",
    url: absoluteUrl("/"),
    inLanguage: "en-IN",
    publisher: { "@id": `${siteUrl}/#organization` },
  };
}

const facilities: { name: string; fact: TextFactKey }[] = [
  { name: "Homestays", fact: "facilityHomestays" },
  { name: "Internet", fact: "facilityInternet" },
  { name: "Power backup", fact: "facilityPowerBackup" },
  { name: "Coworking space", fact: "facilityCoworking" },
  { name: "Music library", fact: "facilityMusicLibrary" },
  { name: "Community spaces", fact: "facilityCommunitySpaces" },
];

export function reyPlaceSchema(): Schema {
  const distance = confirmed("reyDistance");
  const title = confirmed("reyTitle");
  const live = facilities.filter((f) => confirmed(f.fact) === "Live");
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    "@id": `${siteUrl}/rey#place`,
    name: "Rey",
    alternateName: confirmed("reyAdminName"),
    description: [
      distance
        ? `Rey is a village in Sikkim, ${distance}, where RASTA's resident founders live and work.`
        : undefined,
      title ? `RASTA calls it ${title}.` : undefined,
    ]
      .filter(Boolean)
      .join(" "),
    url: absoluteUrl("/rey"),
    address: { "@type": "PostalAddress", addressRegion: "Sikkim", addressCountry: "IN" },
    hasMap: factUrl("reyMapUrl") ?? undefined,
    amenityFeature: live.length
      ? live.map((f) => ({ "@type": "LocationFeatureSpecification", name: f.name, value: true }))
      : undefined,
  };
}

/** FAQPage for the questions that have a final answer. */
export function faqSchema(items: readonly FaqItem[]): Schema | null {
  const answered = items
    .map((item) => ({ item, answer: confirmedText(item.answer) }))
    .filter((x): x is { item: FaqItem; answer: string } => x.answer !== undefined);
  if (answered.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: answered.map(({ item, answer }) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function breadcrumbSchema(path: string): Schema | null {
  const trail = breadcrumbTrail(path);
  if (trail.length < 2) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((route, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: route.title,
      item: absoluteUrl(route.path),
    })),
  };
}
