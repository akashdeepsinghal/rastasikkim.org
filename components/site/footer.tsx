import Link from "next/link";

import { Container } from "@/components/site/container";
import { Fact, Tbc } from "@/components/site/fact";
import { factUrl, tbc, facts } from "@/content/facts";
import { footerColumns, isExternal, type FooterLink } from "@/content/site";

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

export function Footer() {
  return (
    <footer className="border-t border-line bg-cream">
      <Container className="py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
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
        <div className="mt-12 border-t border-line pt-8">
          <p className="font-serif text-h4 font-semibold text-wine">RASTA</p>
          <p className="mt-2 max-w-text text-small text-ink-soft">
            RASTA is run by <Fact k="runBy" />.
          </p>
          <p className="mt-2 text-small text-ink-soft">
            <Fact k="socialLinks" />
          </p>
        </div>
      </Container>
    </footer>
  );
}
