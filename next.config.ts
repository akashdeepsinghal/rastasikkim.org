import type { NextConfig } from "next";

import photoWidths from "./lib/images/photo-widths.json";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // Photos are resized ahead of time (`pnpm photos`), not by the host's optimiser.
    loader: "custom",
    loaderFile: "./lib/images/photo-loader.ts",
    imageSizes: photoWidths.small,
    deviceSizes: photoWidths.large,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The homestay path was dropped on 11 Dec 2026; Rey's families appear on /rey.
      { source: "/homestays", destination: "/rey", permanent: false },
      { source: "/apply/host", destination: "/apply", permanent: false },
      // 12 Dec 2026: the Sikkim founders' form moved from /apply/local to /apply.
      // Query strings (?step=...) carry over, so shared and saved links keep working.
      { source: "/apply/local", destination: "/apply", permanent: true },
      { source: "/apply/local/submitted", destination: "/apply/submitted", permanent: true },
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
