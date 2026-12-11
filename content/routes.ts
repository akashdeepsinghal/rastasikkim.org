// The Phase 1 public routes (CLAUDE.md, Routes). Used by the sitemap, breadcrumbs,
// llms.txt and the accessibility and SEO tests. Keep in step with app/(site).

export type PublicRoute = {
  path: string;
  /** Short name for breadcrumbs and llms.txt. */
  title: string;
  /** Ends with the wine Apply band (plan section F: every marketing page). */
  applyBand: boolean;
  /** Listed in sitemap.xml and open to search engines. */
  indexable: boolean;
};

export const publicRoutes: readonly PublicRoute[] = [
  { path: "/", title: "Home", applyBand: true, indexable: true },
  { path: "/local-founders", title: "For local founders", applyBand: true, indexable: true },
  { path: "/residency", title: "Founders' residency", applyBand: true, indexable: true },
  { path: "/homestays", title: "For homestay owners", applyBand: true, indexable: true },
  { path: "/rey", title: "Rey village", applyBand: true, indexable: true },
  { path: "/community", title: "Community", applyBand: true, indexable: true },
  { path: "/about", title: "About RASTA", applyBand: true, indexable: true },
  { path: "/faq", title: "Questions", applyBand: true, indexable: true },
  { path: "/contact", title: "Contact", applyBand: true, indexable: true },
  { path: "/apply", title: "Apply", applyBand: false, indexable: true },
  { path: "/apply/local", title: "Apply as a local founder", applyBand: false, indexable: true },
  { path: "/apply/residency", title: "Apply for the residency", applyBand: false, indexable: true },
  { path: "/apply/host", title: "Join as a host", applyBand: false, indexable: true },
  { path: "/apply/status", title: "Application status", applyBand: false, indexable: false },
  { path: "/privacy", title: "Privacy notice", applyBand: false, indexable: true },
  { path: "/terms", title: "Terms of use", applyBand: false, indexable: true },
  { path: "/accessibility", title: "Accessibility", applyBand: false, indexable: true },
];

/** Home, then each parent that is itself a page, then the page: "/apply/local" -> Home, Apply, Apply as a local founder. */
export function breadcrumbTrail(path: string): PublicRoute[] {
  const byPath = new Map(publicRoutes.map((r) => [r.path, r]));
  const parts = path.split("/").filter(Boolean);
  const trail = [byPath.get("/")!];
  parts.forEach((_, i) => {
    const route = byPath.get(`/${parts.slice(0, i + 1).join("/")}`);
    if (route) trail.push(route);
  });
  return trail;
}
