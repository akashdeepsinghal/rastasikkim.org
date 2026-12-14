import Link from "next/link";

import { Entrance, RevealItem } from "@/components/motion/reveal";
import { Container } from "@/components/site/container";
import { JsonLd } from "@/components/seo/json-ld";
import { Rich } from "@/components/site/rich";
import type { Copy } from "@/content/copy";
import { breadcrumbSchema } from "@/lib/seo/schema";
import { cn } from "@/lib/utils";

type SectionProps = React.ComponentProps<"section"> & {
  /** Cream for alternate sections; the wine band is ApplyBand. */
  tone?: "paper" | "cream";
};

/** One idea per section, 64px apart on mobile and 96 to 128px on desktop. */
export function Section({ tone = "paper", className, children, ...props }: SectionProps) {
  return (
    <section
      className={cn("py-16 md:py-24 lg:py-32", tone === "cream" && "bg-cream", className)}
      {...props}
    >
      <Container>{children}</Container>
    </section>
  );
}

export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("text-small font-semibold tracking-wide text-teal uppercase", className)}>
      {children}
    </p>
  );
}

export function SectionHeading({
  id,
  children,
  className,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2 id={id} className={cn("max-w-text text-h2", className)}>
      {children}
    </h2>
  );
}

export function Lead({ copy, className }: { copy: Copy; className?: string }) {
  return (
    <p className={cn("max-w-text text-body text-ink-soft", className)}>
      <Rich copy={copy} />
    </p>
  );
}

/**
 * Top of every page: an H1 and one sentence that says what the page is about. Arriving
 * from another page in the site, the lines settle in one after another; on a full page
 * load they are simply there.
 */
export function PageHeader({
  eyebrow,
  title,
  intro,
  path,
  children,
}: {
  eyebrow?: string;
  title: Copy;
  intro: Copy;
  /** The page's path, for its BreadcrumbList structured data. */
  path?: string;
  children?: React.ReactNode;
}) {
  const breadcrumbs = path ? breadcrumbSchema(path) : null;
  return (
    <header className="border-b border-line">
      {breadcrumbs ? <JsonLd data={breadcrumbs} /> : null}
      <Container className="py-16 md:py-24">
        <Entrance stagger>
          <RevealItem>
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            <h1 className={cn("max-w-text text-h1", eyebrow && "mt-3")}>
              <Rich copy={title} />
            </h1>
          </RevealItem>
          <RevealItem>
            <Lead copy={intro} className="mt-6 text-h4 leading-snug" />
          </RevealItem>
          {children ? <RevealItem>{children}</RevealItem> : null}
        </Entrance>
      </Container>
    </header>
  );
}

/** Secondary action: text with an arrow (plan section J). */
export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex min-h-11 items-center gap-2 font-medium text-teal underline-offset-4 hover:underline",
        className,
      )}
    >
      {children}
      <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}

/** Paragraphs of copy inside a section. */
export function Prose({
  paragraphs,
  className,
}: {
  paragraphs: readonly Copy[];
  className?: string;
}) {
  return (
    <div className={cn("max-w-text space-y-4 text-body text-ink", className)}>
      {paragraphs.map((copy, i) => (
        <p key={i}>
          <Rich copy={copy} />
        </p>
      ))}
    </div>
  );
}

/** A plain bulleted list of copy items. */
export function CopyList({ items, className }: { items: readonly Copy[]; className?: string }) {
  return (
    <ul className={cn("max-w-text space-y-3", className)}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-teal" />
          <span>
            <Rich copy={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}
