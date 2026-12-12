import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // AVIF first (smaller), WebP for browsers without it. Photos use quality 60.
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75],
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
