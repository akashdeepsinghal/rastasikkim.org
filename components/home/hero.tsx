import Link from "next/link";

import { Container } from "@/components/site/container";
import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { ArrowLink } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { hero } from "@/content/home";
import { photoProps } from "@/content/photos";

/** Section 1. Text on cream beside the photo, never over it. */
export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="bg-cream">
      <Container className="grid items-center gap-10 py-16 md:py-24 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <p className="inline-flex flex-wrap items-center gap-x-2 rounded-lg border border-line bg-paper px-4 py-2 text-small text-ink">
            <Rich copy={hero.status} />
          </p>
          <h1 id="hero-heading" className="mt-6 text-h1">
            {hero.headline}
          </h1>
          <p className="mt-6 max-w-text text-h4 leading-snug text-ink-soft">
            <Rich copy={hero.supporting} />
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button asChild>
              <Link href={hero.primary.href}>{hero.primary.label}</Link>
            </Button>
            <ArrowLink href={hero.secondary.href}>{hero.secondary.label}</ArrowLink>
          </div>
        </div>
        <Photo
          {...photoProps(hero.photo)}
          aspect="4/3"
          className="lg:col-span-6"
          sizes="(min-width: 1200px) 564px, (min-width: 1024px) 47vw, calc(100vw - 48px)"
          priority
        />
      </Container>
    </section>
  );
}
