import type { MetadataRoute } from "next";

import { publicRoutes } from "@/content/routes";
import { absoluteUrl } from "@/lib/seo/site";

/** Indexable public routes. No lastModified: a build-time date would be guesswork. */
export default function sitemap(): MetadataRoute.Sitemap {
  return publicRoutes
    .filter((route) => route.indexable)
    .map((route) => ({
      url: absoluteUrl(route.path),
      changeFrequency: "monthly",
      priority: route.path === "/" ? 1 : route.path.split("/").length === 2 ? 0.8 : 0.5,
    }));
}
