import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, Inter } from "next/font/google";
import { MotionProvider } from "@/components/motion/provider";
import { siteUrl } from "@/lib/seo/site";

import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RASTA: Sikkim is a place to build",
    template: "%s | RASTA",
  },
  description:
    "Sikkim's home for founders: grow your business with RASTA in Sikkim, or come from anywhere to build your startup in Rey.",
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#faf7f1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">
        <MotionProvider>{children}</MotionProvider>
        {/* Cookieless page analytics; only reports on Vercel deployments. */}
        <Analytics />
      </body>
    </html>
  );
}
