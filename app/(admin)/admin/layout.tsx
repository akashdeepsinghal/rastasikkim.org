import type { Metadata } from "next";

// Staff only: never in search results (robots.txt also disallows /admin), and no
// third-party analytics (the site's tags live in the (site) layout, not here).
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | RASTA Admin" },
  robots: { index: false, follow: false },
};

/** The review team's area. 15px app text (CLAUDE.md); each page decides who may see it. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-full flex-1 flex-col bg-paper text-app">{children}</div>;
}
