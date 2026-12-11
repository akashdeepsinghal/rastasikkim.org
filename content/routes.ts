// The Phase 1 public routes (CLAUDE.md, Routes). Used by the sitemap and the
// accessibility and SEO tests. Keep in step with app/(site).

export type PublicRoute = {
  path: string;
  /** Ends with the wine Apply band (plan section F: every marketing page). */
  applyBand: boolean;
  /** Listed in sitemap.xml and open to search engines. */
  indexable: boolean;
};

export const publicRoutes: readonly PublicRoute[] = [
  { path: "/", applyBand: true, indexable: true },
  { path: "/local-founders", applyBand: true, indexable: true },
  { path: "/residency", applyBand: true, indexable: true },
  { path: "/homestays", applyBand: true, indexable: true },
  { path: "/rey", applyBand: true, indexable: true },
  { path: "/community", applyBand: true, indexable: true },
  { path: "/about", applyBand: true, indexable: true },
  { path: "/faq", applyBand: true, indexable: true },
  { path: "/contact", applyBand: true, indexable: true },
  { path: "/apply", applyBand: false, indexable: true },
  { path: "/apply/local", applyBand: false, indexable: true },
  { path: "/apply/residency", applyBand: false, indexable: true },
  { path: "/apply/host", applyBand: false, indexable: true },
  { path: "/apply/status", applyBand: false, indexable: false },
  { path: "/sign-in", applyBand: false, indexable: false },
  { path: "/privacy", applyBand: false, indexable: true },
  { path: "/terms", applyBand: false, indexable: true },
  { path: "/accessibility", applyBand: false, indexable: true },
];
