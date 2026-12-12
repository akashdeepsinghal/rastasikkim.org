import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";

import { Container } from "@/components/site/container";
import { Fact } from "@/components/site/fact";
import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { ArrowLink, Eyebrow } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { hero } from "@/content/home";
import { photoProps } from "@/content/photos";

/** Section 2. Text on cream beside the photo, never over it. */
export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="bg-cream">
      <Container className="grid items-center gap-10 pt-6 pb-16 md:pt-6 md:pb-24 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <div className="mb-8 flex items-center gap-4">
            <Image
              src={hero.initiative.logo.src}
              alt={hero.initiative.logo.alt}
              width={hero.initiative.logo.width}
              height={hero.initiative.logo.height}
              // Pre-sized at 3x for crisp thin lines; the optimiser's resampling softens them.
              unoptimized
              loading="eager"
              className="h-20 w-auto shrink-0 md:h-24"
            />
            <p className="border-l border-line pl-4 text-small leading-snug text-ink-soft">
              {hero.initiative.lead}
              <span className="block font-semibold text-ink">
                <Fact k={hero.initiative.fact} />
              </span>
            </p>
          </div>
          <Eyebrow>
            {hero.eyebrow.map((part, i) => (
              <Fragment key={part}>
                {i > 0 ? (
                  <>
                    <span aria-hidden className="mx-2 text-ink-soft/60">
                      |
                    </span>
                    <span className="sr-only">, </span>
                  </>
                ) : null}
                {part}
              </Fragment>
            ))}
          </Eyebrow>
          <h1 id="hero-heading" className="mt-4 text-h1">
            {hero.headline}
          </h1>
          <div className="mt-6 max-w-text space-y-4 text-h4 leading-snug text-ink-soft">
            {hero.supporting.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button asChild>
              <Link href={hero.primary.href}>{hero.primary.label}</Link>
            </Button>
            <ArrowLink href={hero.secondary.href}>{hero.secondary.label}</ArrowLink>
          </div>
          <ul className="mt-10 grid max-w-text grid-cols-3 gap-4 border-t border-line pt-6">
            {hero.promises.map((key) => (
              <li key={key} className="text-small font-semibold text-ink md:text-body">
                <Fact k={key} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-small text-ink-soft">
            <Rich copy={hero.deadline} />
          </p>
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
