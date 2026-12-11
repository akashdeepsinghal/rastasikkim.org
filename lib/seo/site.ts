/**
 * The public origin for canonical URLs, the sitemap, OG images and JSON-LD.
 * Set NEXT_PUBLIC_SITE_URL per environment; on Vercel it falls back to the
 * project's production domain.
 */
const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (vercelProduction ? `https://${vercelProduction}` : "https://rastasikkim.org")
).replace(/\/$/, "");

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path === "/" ? "/" : path}`;
}

/** Only the production deployment may be indexed; previews and local builds stay out. */
export function isProductionSite(): boolean {
  return process.env.VERCEL_ENV === "production";
}
