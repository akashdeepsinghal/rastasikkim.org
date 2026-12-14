"use client";

import { Suspense } from "react";
import Link from "next/link";
import { MenuIcon, XIcon } from "lucide-react";
import { m, stagger, type Variants } from "motion/react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { duration, ease, staggerFast } from "@/components/motion/tokens";
import { Button } from "@/components/ui/button";
import { NavLinks, StaticNavLinks } from "@/components/site/nav-links";
import { Wordmark } from "@/components/site/wordmark";
import { applyLink, primaryNav, secondaryNav } from "@/content/site";

// As the menu opens, its links arrive one after another, top to bottom.
const menu: Variants = {
  hidden: {},
  visible: { transition: { delayChildren: stagger(staggerFast, { startDelay: 0.05 }) } },
};
const menuItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: duration.base, ease } },
};

const closeOnClick = (link: React.ReactElement) => (
  <m.div variants={menuItem}>
    <DialogPrimitive.Close asChild>{link}</DialogPrimitive.Close>
  </m.div>
);

const primaryLinkClass =
  "flex min-h-12 items-center font-serif text-h3 text-ink transition-colors duration-150 hover:text-teal";
const secondaryLinkClass =
  "flex min-h-11 items-center text-body text-ink-soft transition-colors duration-150 hover:text-teal";

/**
 * Full-screen menu for small screens. Its top bar repeats the header, so the
 * Apply button stays visible while the menu is open.
 */
export function MobileMenu() {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <MenuIcon aria-hidden className="size-6" />
          <span className="sr-only">Open menu</span>
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-paper lg:hidden data-open:animate-fade-in data-closed:animate-fade-out"
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
          <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line px-6">
            <DialogPrimitive.Close asChild>
              <Wordmark />
            </DialogPrimitive.Close>
            <div className="flex items-center gap-2">
              <DialogPrimitive.Close asChild>
                <Button asChild className="px-5">
                  <Link href={applyLink.href}>{applyLink.label}</Link>
                </Button>
              </DialogPrimitive.Close>
              <DialogPrimitive.Close asChild>
                <Button variant="ghost" size="icon">
                  <XIcon aria-hidden className="size-6" />
                  <span className="sr-only">Close menu</span>
                </Button>
              </DialogPrimitive.Close>
            </div>
          </div>
          <m.nav
            aria-label="Main"
            className="flex flex-col gap-8 px-6 py-8"
            variants={menu}
            initial="hidden"
            animate="visible"
          >
            <Suspense
              fallback={
                <StaticNavLinks
                  links={primaryNav}
                  linkClassName={primaryLinkClass}
                  wrap={closeOnClick}
                />
              }
            >
              <NavLinks links={primaryNav} linkClassName={primaryLinkClass} wrap={closeOnClick} />
            </Suspense>
            <Suspense
              fallback={
                <StaticNavLinks
                  links={secondaryNav}
                  className="border-t border-line pt-6"
                  linkClassName={secondaryLinkClass}
                  wrap={closeOnClick}
                />
              }
            >
              <NavLinks
                links={secondaryNav}
                className="border-t border-line pt-6"
                linkClassName={secondaryLinkClass}
                wrap={closeOnClick}
              />
            </Suspense>
          </m.nav>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
