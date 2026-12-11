import { Container } from "@/components/site/container";
import { Rich } from "@/components/site/rich";
import { factText, factUrl, isTbc } from "@/content/facts";
import { nomadSikkim } from "@/content/home";

/** "From the creators of Nomad Sikkim": the track record, right after the hero. */
export function NomadSikkim() {
  const href = factUrl("nomadSikkimUrl");
  // Figures render only once confirmed (CLAUDE.md: Yakten figures need one signed-off set).
  const figures = nomadSikkim.figures
    .map((f) => ({ ...f, value: factText(f.fact) }))
    .filter((f) => !isTbc(f.value));

  return (
    <section aria-labelledby="nomad-sikkim-heading" className="border-b border-line">
      <Container className="grid gap-10 py-12 md:py-16 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-6">
          <h2 id="nomad-sikkim-heading" className="text-h3">
            {nomadSikkim.headline}
          </h2>
          <p className="mt-4 max-w-text text-ink-soft">
            <Rich copy={nomadSikkim.supporting} />
          </p>
          <p className="mt-3 max-w-text text-ink-soft">
            <Rich copy={nomadSikkim.award} />
          </p>
          {href ? (
            <a
              href={href}
              rel="noopener"
              target="_blank"
              className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-teal underline-offset-4 hover:underline"
            >
              {nomadSikkim.link.label} <span aria-hidden>↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : null}
        </div>
        {figures.length > 0 ? (
          <div className="lg:col-span-6">
            <dl className="grid grid-cols-3 gap-6">
              {figures.map((f) => (
                <div key={f.fact}>
                  <dd className="font-serif text-h2">{f.value}</dd>
                  <dt className="text-small text-ink-soft">{f.label}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-small text-ink-soft">{nomadSikkim.figuresSource}</p>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
