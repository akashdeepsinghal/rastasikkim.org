import { ExternalLink } from "@/components/home/external-link";
import { Reveal, RevealItem } from "@/components/motion/reveal";
import { delayStep, staggerSlow } from "@/components/motion/tokens";
import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { Eyebrow, Prose, Section, SectionHeading } from "@/components/site/section";
import { factText, isTbc } from "@/content/facts";
import { aboutStoryStops, story, type Stop } from "@/content/home";
import { photoProps } from "@/content/photos";
import { sectionIds } from "@/content/site";

/** Yakten, Gumpadara, Rey. Also used on /about, which keeps its own labels. */
export function StoryTimeline({ stops = aboutStoryStops }: { stops?: readonly Stop[] }) {
  return (
    <Reveal as="ol" stagger={staggerSlow} className="grid gap-8 md:grid-cols-3">
      {stops.map((stop, i) => (
        <RevealItem as="li" key={i} className="border-t-2 border-ink pt-4">
          <p className="text-small text-ink-soft">
            <Rich copy={stop.when} />
          </p>
          <p className="mt-1 font-serif text-h4">
            <Rich copy={stop.place} />
          </p>
          <Photo
            {...photoProps(stop.photo)}
            aspect="4/3"
            className="mt-4"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        </RevealItem>
      ))}
    </Reveal>
  );
}

/** Section 9: from the creators of Nomad Sikkim. The track record and the idea RASTA grew from. */
export function Story() {
  // Figures render only once confirmed (CLAUDE.md: Yakten figures need one signed-off set).
  const figures = story.figures
    .map((f) => ({ ...f, value: factText(f.fact) }))
    .filter((f) => !isTbc(f.value));

  return (
    <Section
      id={sectionIds.story}
      aria-labelledby="story-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-7">
          <Eyebrow>{story.eyebrow}</Eyebrow>
          <SectionHeading id="story-heading" className="mt-3">
            {story.headline}
          </SectionHeading>
          <Prose paragraphs={story.paragraphs} className="mt-6" />
        </Reveal>
        {figures.length > 0 ? (
          <Reveal delay={delayStep} className="lg:col-span-5 lg:pt-12">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-8">
              {figures.map((f) => (
                <div key={f.fact} className="flex flex-col-reverse">
                  <dt className="text-small text-ink-soft">{f.label}</dt>
                  <dd className="font-serif text-h2 text-ink">{f.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-small text-ink-soft">{story.figuresSource}</p>
            <p className="mt-2 text-small text-ink-soft">
              <Rich copy={story.award} />
            </p>
            <ExternalLink urlFact="nomadSikkimUrl" className="mt-4">
              {story.link.label}
            </ExternalLink>
          </Reveal>
        ) : null}
      </div>
      <div className="mt-14">
        <StoryTimeline stops={story.stops} />
      </div>
    </Section>
  );
}
