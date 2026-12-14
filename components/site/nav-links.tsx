"use client";

import Link from "next/link";
import { m } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { glide } from "@/components/motion/tokens";
import type { InternalLink } from "@/content/site";
import { cn } from "@/lib/utils";

type NavLinksProps = {
  links: readonly InternalLink[];
  className?: string;
  linkClassName?: string;
  /** Wraps each link, e.g. in a DialogClose so the mobile menu closes on navigation. */
  wrap?: (link: React.ReactElement, href: string) => React.ReactNode;
  /**
   * Desktop header only: a soft highlight follows the pointer from link to link, and an
   * underline marks where the reader is, gliding to the next link as that changes.
   */
  indicators?: boolean;
};

function isCurrent(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * On the homepage, the main-nav section the reader has scrolled into: the last one whose
 * top has passed a line a third of the way down the screen. Null above the first.
 */
function useSectionInView(links: readonly InternalLink[], enabled: boolean): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const targets = links.flatMap(({ href }) => {
      const id = href.split("#")[1];
      const element = id ? document.getElementById(id) : null;
      return element ? [{ href, element }] : [];
    });
    if (targets.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      let current: string | null = null;
      for (const { href, element } of targets) {
        if (element.getBoundingClientRect().top <= line) current = href;
      }
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [links, enabled]);
  return enabled ? active : null;
}

function NavList({
  links,
  className,
  linkClassName,
  wrap,
  indicators = false,
  pathname,
}: NavLinksProps & {
  pathname: string | null;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const inView = useSectionInView(links, indicators && pathname === "/");
  return (
    <ul className={className} onMouseLeave={indicators ? () => setHovered(null) : undefined}>
      {links.map(({ href, label }) => {
        const current = isCurrent(pathname, href);
        // Visual only: the reader's place on the homepage, not a change of page.
        const marked = current || inView === href;
        const link = (
          <Link
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(linkClassName, indicators && "relative", marked && "text-teal")}
            onMouseEnter={indicators ? () => setHovered(href) : undefined}
          >
            {indicators && hovered === href ? (
              <m.span
                aria-hidden
                layoutId="nav-hover"
                className="absolute inset-x-0 inset-y-1.5 rounded-button bg-cream"
                transition={glide}
              />
            ) : null}
            {indicators && marked ? (
              <m.span
                aria-hidden
                layoutId="nav-current"
                className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-teal"
                transition={glide}
              />
            ) : null}
            {indicators ? <span className="relative">{label}</span> : label}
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
