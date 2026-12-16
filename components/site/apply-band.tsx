import Link from "next/link";

import { Container } from "@/components/site/container";
import { Button } from "@/components/ui/button";
import { applyPaths, type Door } from "@/content/site";
import { trackClick } from "@/lib/analytics/track";

type ApplyBandProps = {
  /** The path this page is about. Without one, the band offers both paths. */
  door?: Door;
  heading?: string;
  text?: string;
};

const order: readonly Door[] = ["local", "residency"];

/**
 * The page's one wine band (CLAUDE.md). Every page ends with it, offering the
 * path that page is about (plan section F). Centred, as the final call.
 */
export function ApplyBand({
  door,
  heading = "Build here.",
  text = "Pick your path. Each application saves as you go.",
}: ApplyBandProps) {
  const doors = door ? [door] : order;
  return (
    <section
      data-surface="dark"
      aria-labelledby="apply-band-heading"
      className="bg-wine text-paper"
    >
      <Container className="py-16 text-center md:py-24">
        <h2 id="apply-band-heading" className="text-h2 text-paper">
          {heading}
        </h2>
        <p className="mx-auto mt-4 max-w-text text-paper/90">{text}</p>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          {doors.map((key) => (
            <Button key={key} asChild variant="on-dark">
              <Link
                href={applyPaths[key].href}
                {...trackClick("cta_click", {
                  cta: applyPaths[key].label,
                  location: "apply_band",
                  destination: applyPaths[key].href,
                })}
              >
                {applyPaths[key].label}
              </Link>
            </Button>
          ))}
        </div>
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
