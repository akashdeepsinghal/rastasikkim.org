import Link from "next/link";

import { Container } from "@/components/site/container";
import { Rich } from "@/components/site/rich";
import { Button } from "@/components/ui/button";
import { finalCta } from "@/content/home";
import { applyCta } from "@/content/site";

/** Section 13: the homepage's one wine band (CLAUDE.md), with the single primary ask. */
export function FinalCta() {
  return (
    <section data-surface="dark" aria-labelledby="final-cta-heading" className="bg-wine text-paper">
      <Container className="py-16 text-center md:py-24">
        <h2 id="final-cta-heading" className="text-h2 text-paper">
          {finalCta.heading}
        </h2>
        <p className="mx-auto mt-4 max-w-text text-paper/90">{finalCta.text}</p>
        <p className="mx-auto mt-3 max-w-text font-medium text-paper">
          <Rich copy={finalCta.deadline} />
        </p>
        <div className="mt-8 flex justify-center">
          <Button asChild variant="on-dark" className="w-full sm:w-auto">
            <Link href={applyCta.href}>{applyCta.label}</Link>
          </Button>
        </div>
        <p className="mt-4 text-small text-paper/90">
          <Rich copy={finalCta.reassurance} />
        </p>
        <p className="mt-6 text-small">
          <Link
            href="/contact"
            className="inline-flex min-h-11 items-center text-paper underline underline-offset-4"
          >
            Questions? Write to us.
          </Link>
        </p>
      </Container>
    </section>
  );
}
