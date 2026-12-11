import type { MetadataRoute } from "next";

import { absoluteUrl, isProductionSite } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  if (!isProductionSite()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Signed-in and staff areas are never for search engines.
      disallow: ["/admin", "/apply/status", "/sign-in", "/auth/"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
