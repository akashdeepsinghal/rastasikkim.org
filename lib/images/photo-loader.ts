"use client";

/**
 * The next/image loader (next.config.ts). Photos are resized ahead of time by
 * `pnpm photos` and served as plain files, so they never depend on the host's image
 * optimiser or its quota (Vercel answered 402 for photos in December 2026).
 * Logos use `unoptimized`, so they do not pass through here.
 */
export default function photoLoader({ src, width }: { src: string; width: number }): string {
  const photo = /^\/photos\/([^/]+)\.jpg$/.exec(src);
  if (!photo) {
    throw new Error(`No prepared sizes for ${src}: add it to public/photos, or use unoptimized.`);
  }
  return `/photos/sized/${photo[1]}-${width}.webp`;
}
