"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { InternalLink } from "@/content/site";
import { cn } from "@/lib/utils";

type NavLinksProps = {
  links: readonly InternalLink[];
  className?: string;
  linkClassName?: string;
  /** Wraps each link, e.g. in a DialogClose so the mobile menu closes on navigation. */
  wrap?: (link: React.ReactElement, href: string) => React.ReactNode;
};

function isCurrent(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  links,
  className,
  linkClassName,
  wrap,
  pathname,
}: NavLinksProps & {
  pathname: string | null;
}) {
  return (
    <ul className={className}>
      {links.map(({ href, label }) => {
        const current = isCurrent(pathname, href);
        const link = (
          <Link
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(linkClassName, current && "text-teal")}
          >
            {label}
          </Link>
        );
        return <li key={href}>{wrap ? wrap(link, href) : link}</li>;
      })}
    </ul>
  );
}

/** Nav links that mark the current page. Render inside <Suspense> with StaticNavLinks as fallback. */
export function NavLinks(props: NavLinksProps) {
  const pathname = usePathname();
  return <NavList {...props} pathname={pathname} />;
}

export function StaticNavLinks(props: NavLinksProps) {
  return <NavList {...props} pathname={null} />;
}
