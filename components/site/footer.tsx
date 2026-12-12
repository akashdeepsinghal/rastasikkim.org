import Link from "next/link";

import { Container } from "@/components/site/container";
import { Tbc } from "@/components/site/fact";
import { SocialLinks } from "@/components/site/social-links";
import { RastaLogo } from "@/components/site/wordmark";
import { factUrl, tbc, facts } from "@/content/facts";
import {
  footerColumns,
  footerPlace,
  footerTagline,
  isExternal,
  type FooterLink,
} from "@/content/site";

const linkClass =
  "inline-flex min-h-11 items-center text-small text-ink transition-colors duration-150 hover:text-teal";

function FooterItem({ link }: { link: FooterLink }) {
  if (isExternal(link)) {
    const href = factUrl(link.urlFact);
    // Unconfirmed URLs render a TBC marker, never a guessed link.
    if (!href) {
      return (
        <span className="inline-flex min-h-11 items-center gap-1 text-small text-ink-soft">
          {link.label} <Tbc>{tbc(facts[link.urlFact].label)}</Tbc>
        </span>
      );
    }
    return (
      <a href={href} className={linkClass} rel="noopener" target="_blank">
        {link.label}
        <span aria-hidden className="ml-1">
          ↗
        </span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link href={link.href} className={linkClass}>
      {link.label}
    </Link>
  );
}

/** Minimal footer: the name, what it stands for, where it is, and the links people look for. */
export function Footer() {
  return (
    <footer className="border-t border-line bg-cream">
      <Container className="grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <RastaLogo className="h-8" />
          <p className="mt-4 text-small text-ink">{footerTagline}</p>
          <p className="mt-2 text-small text-ink-soft">{footerPlace}</p>
          <SocialLinks className="mt-4" />
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:col-span-8">
          {footerColumns.map((column) => (
            <div key={column.heading}>
              <h2 className="font-sans text-small font-semibold tracking-wide text-ink-soft uppercase">
                {column.heading}
              </h2>
              <ul className="mt-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <FooterItem link={link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
    </footer>
  );
}
