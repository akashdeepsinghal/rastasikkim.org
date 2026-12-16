/**
 * Every third-party tag the site loads, in one place. To add a tag, give it an id
 * here and a component in `components/analytics` (see README there).
 *
 * Tag ids are public (they ship in the page), so they live in code. An env var with
 * the same name overrides each one, for a test container on a preview deployment.
 *
 * Add each tool in ONE place: either as a tag inside the GTM container (preferred,
 * no deploy needed) or here. Both would count every visit twice.
 */
export const tagIds = {
  /** Google Tag Manager container. GA4 and most other tags are managed inside it. */
  gtm: process.env.NEXT_PUBLIC_GTM_ID || "GTM-MTM5ZD9Q",
  /** Meta (Facebook) Pixel. Off until an id is set. */
  metaPixel: process.env.NEXT_PUBLIC_META_PIXEL_ID || null,
} as const;

/**
 * Tags load on the production deployment only, so local runs, previews and the
 * Playwright tests never pollute the numbers. `NEXT_PUBLIC_ANALYTICS=on` forces them
 * on (to test a container locally); `off` forces them off.
 */
export function analyticsEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_ANALYTICS;
  if (flag === "on") return true;
  if (flag === "off") return false;
  return process.env.VERCEL_ENV === "production";
}
