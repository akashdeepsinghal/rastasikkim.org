import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { ArrowLink, Eyebrow, Lead, Section, SectionHeading } from "@/components/site/section";
import { story } from "@/content/home";
import { photoProps } from "@/content/photos";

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
            {...photoProps(stop.photo)}
            aspect="4/3"
            className="mt-4"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        </li>
      ))}
    </ol>
  );
}

/** From Yakten to Rey: how the guests-as-mentors idea grew into RASTA. */
export function Story() {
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
      <ArrowLink href={story.primary.href} className="mt-10">
        {story.primary.label}
      </ArrowLink>
    </Section>
  );
}
