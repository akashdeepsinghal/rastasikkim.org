import { Suspense } from "react";
import Link from "next/link";

import { Container } from "@/components/site/container";
import { MobileMenu } from "@/components/site/mobile-menu";
import { NavLinks, StaticNavLinks } from "@/components/site/nav-links";
import { Wordmark } from "@/components/site/wordmark";
import { Button } from "@/components/ui/button";
import { applyLink, primaryNav } from "@/content/site";

const navLinkClass =
  "inline-flex min-h-11 items-center px-3 text-small font-medium text-ink transition-colors duration-150 hover:text-teal";

/** Sticky so the Apply button is always visible (plan section J, Mobile). */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <Container className="flex h-16 items-center justify-between gap-4 md:h-20">
        <Wordmark />
        <nav aria-label="Main" className="hidden lg:block">
          <Suspense
            fallback={
              <StaticNavLinks
                links={primaryNav}
                className="flex items-center gap-1"
                linkClassName={navLinkClass}
                indicators
              />
            }
          >
            <NavLinks
              links={primaryNav}
              className="flex items-center gap-1"
              linkClassName={navLinkClass}
              indicators
            />
          </Suspense>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild className="px-5">
            <Link href={applyLink.href}>{applyLink.label}</Link>
          </Button>
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
