import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { ArrowLink, Eyebrow, Lead, Section, SectionHeading } from "@/components/site/section";
import { factText, factUrl, isTbc } from "@/content/facts";
import { story } from "@/content/home";

/** Yakten, Gumpadara, Rey. Reused on /about. */
export function StoryTimeline() {
  return (
    <ol className="grid gap-8 md:grid-cols-3">
      {story.stops.map((stop, i) => (
        <li key={i} className="border-t-2 border-ink pt-4">
          <p className="text-small text-ink-soft">
            <Rich copy={stop.when} />
          </p>
          <p className="mt-1 font-serif text-h4">
            <Rich copy={stop.place} />
          </p>
          <Photo
            subject={stop.photo}
            aspect="3/2"
            className="mt-4"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        </li>
      ))}
    </ol>
  );
}

/** Yakten figures render only once confirmed (CLAUDE.md: none until one dated set is signed off). */
function ConfirmedFigures() {
  const figures = story.figures
    .map((f) => ({ ...f, value: factText(f.fact) }))
    .filter((f) => !isTbc(f.value));
  if (figures.length === 0) return null;
  return (
    <div className="mt-10">
      <dl className="grid gap-8 md:grid-cols-3">
        {figures.map((f) => (
          <div key={f.fact}>
            <dt className="text-small text-ink-soft">{f.label}</dt>
            <dd className="font-serif text-h2">{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-small text-ink-soft">{story.figuresSource}</p>
    </div>
  );
}

/** Section 7: credibility through track record. */
export function Story() {
  const nomadSikkim = factUrl("nomadSikkimUrl");
  return (
    <Section tone="cream" aria-labelledby="story-heading">
      <Eyebrow>{story.eyebrow}</Eyebrow>
      <SectionHeading id="story-heading" className="mt-3">
        {story.headline}
      </SectionHeading>
      <Lead copy={story.supporting} className="mt-6" />
      <div className="mt-12">
        <StoryTimeline />
      </div>
      <ConfirmedFigures />
      <div className="mt-10 flex flex-col gap-2 sm:flex-row sm:gap-8">
        <ArrowLink href={story.primary.href}>{story.primary.label}</ArrowLink>
        {nomadSikkim ? (
          <a
            href={nomadSikkim}
            rel="noopener"
            target="_blank"
            className="inline-flex min-h-11 items-center gap-2 font-medium text-teal underline-offset-4 hover:underline"
          >
            Nomad Sikkim <span aria-hidden>↗</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : null}
      </div>
    </Section>
  );
}
