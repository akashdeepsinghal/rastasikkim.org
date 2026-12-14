import { ExternalLink } from "@/components/home/external-link";
import { Reveal, RevealItem } from "@/components/motion/reveal";
import { staggerSlow } from "@/components/motion/tokens";
import { Photo } from "@/components/site/photo";
import { Eyebrow, Prose, Section, SectionHeading } from "@/components/site/section";
import { LastUpdated, StatusTag } from "@/components/site/status-tag";
import { facts, factText, isTbc } from "@/content/facts";
import { rey } from "@/content/home";
import { photoProps } from "@/content/photos";
import { sectionIds } from "@/content/site";

/**
 * Section 10: the one Rey section. Part of the story and the vision, not a second
 * programme: no application, dates or eligibility here. Facilities show only once
 * their status is confirmed, each with its tag and last-updated date.
 */
export function Rey() {
  const dimensions = rey.dimensions.map((d) => ({
    ...d,
    facilities: d.facilities.filter((f) => facts[f.status].confirmed && !isTbc(factText(f.status))),
  }));
  const [lead, second] = rey.photos;

  return (
    <Section
      id={sectionIds.rey}
      tone="cream"
      aria-labelledby="rey-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        <Reveal className="lg:col-span-6">
          <Eyebrow>{rey.eyebrow}</Eyebrow>
          <SectionHeading id="rey-heading" className="mt-3">
            {rey.headline}
          </SectionHeading>
          <Prose paragraphs={rey.paragraphs} className="mt-6" />
        </Reveal>
        <Reveal stagger={staggerSlow} className="grid grid-cols-5 gap-4 lg:col-span-6">
          {lead ? (
            <RevealItem className="col-span-3">
              <Photo
                {...photoProps(lead)}
                aspect="3/4"
                sizes="(min-width: 1200px) 340px, (min-width: 1024px) 28vw, 60vw"
              />
            </RevealItem>
          ) : null}
          {second ? (
            <RevealItem className="col-span-2 mt-12">
              <Photo
                {...photoProps(second)}
                aspect="3/4"
                sizes="(min-width: 1200px) 220px, (min-width: 1024px) 18vw, 40vw"
              />
            </RevealItem>
          ) : null}
        </Reveal>
      </div>
      <Reveal as="ul" stagger className="mt-14 grid gap-8 md:grid-cols-3">
        {dimensions.map((d) => (
          <RevealItem as="li" key={d.title} className="border-t-2 border-ink pt-5">
            <h3 className="text-h4 font-semibold">{d.title}</h3>
            <p className="mt-2 text-ink-soft">{d.text}</p>
            {d.facilities.length > 0 ? (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {d.facilities.map((f) => (
                  <li key={f.name} className="flex flex-col gap-1 py-3">
                    <span className="flex flex-wrap items-center gap-3">
                      <span className="font-medium">{f.name}</span>
                      <StatusTag k={f.status} />
                    </span>
                    <LastUpdated k={f.status} />
                  </li>
                ))}
              </ul>
            ) : null}
          </RevealItem>
        ))}
      </Reveal>
      <ExternalLink urlFact={rey.more.urlFact} className="mt-8">
        {rey.more.label}
      </ExternalLink>
    </Section>
  );
}
