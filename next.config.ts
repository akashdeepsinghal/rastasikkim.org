import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      // CLAUDE.md: /who-should-apply redirects to the anchor on /residency.
      {
        source: "/who-should-apply",
        destination: "/residency#who-should-apply",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
