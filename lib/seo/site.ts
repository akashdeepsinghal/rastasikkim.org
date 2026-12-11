/**
 * The public origin for canonical URLs, the sitemap, OG images and JSON-LD.
 * Production is https://www.rastasikkim.org (the bare domain should redirect to it).
 * Override with NEXT_PUBLIC_SITE_URL for local builds.
 */
export const SITE_ORIGIN = "https://www.rastasikkim.org";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? SITE_ORIGIN).replace(/\/$/, "");

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path === "/" ? "/" : path}`;
}

/** Only the production deployment may be indexed; previews and local builds stay out. */
export function isProductionSite(): boolean {
  return process.env.VERCEL_ENV === "production";
}
