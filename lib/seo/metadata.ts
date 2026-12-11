import type { Metadata } from "next";

type PageMetadataInput = {
  /** Page title; the root layout appends "| RASTA". */
  title: string;
  /** One plain sentence. No unconfirmed facts. */
  description: string;
  /** Path of the page, used as its canonical URL. */
  path: string;
  /** Keep the page out of search results (applicant and staff pages). */
  noIndex?: boolean;
};

export function pageMetadata({ title, description, path, noIndex }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "RASTA",
      locale: "en_IN",
      type: "website",
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
