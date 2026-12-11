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
  /** The route has its own opengraph-image file, which the default would otherwise override. */
  ownOgImage?: boolean;
};

/** The shared card (app/opengraph-image.tsx). Routes with their own opengraph-image override it. */
const defaultOgImage = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "RASTA: Sikkim is a place to build.",
};

export function pageMetadata({
  title,
  description,
  path,
  noIndex,
  ownOgImage,
}: PageMetadataInput): Metadata {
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
      ...(ownOgImage ? {} : { images: [defaultOgImage] }),
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
