import { ExternalLink } from "@/components/home/external-link";
import { Reveal } from "@/components/motion/reveal";
import { delayStep } from "@/components/motion/tokens";
import { Eyebrow, Prose, Section, SectionHeading } from "@/components/site/section";
import { oneFamily } from "@/content/home";
import { sectionIds } from "@/content/site";

/**
 * A short statement between "By founders, for founders" and the programme: the state
 * mission RASTA is aligned with. It continues the paper section above it, divided by a
 * rule, so the paper and cream bands still alternate.
 */
export function OneFamily() {
  return (
    <Section
      id={sectionIds.oneFamily}
      aria-labelledby="one-family-heading"
      className="scroll-mt-16 pt-0 md:scroll-mt-20 md:pt-0 lg:pt-0"
    >
      <div className="grid gap-8 border-t border-line pt-12 md:pt-16 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-5">
          <Eyebrow>{oneFamily.eyebrow}</Eyebrow>
          <SectionHeading id="one-family-heading" className="mt-3 text-wine">
            {oneFamily.headline}
          </SectionHeading>
        </Reveal>
        <Reveal delay={delayStep} className="lg:col-span-6 lg:col-start-7">
          <Prose paragraphs={oneFamily.paragraphs} />
          <p className="mt-8 text-small text-ink-soft">{oneFamily.newsLabel}</p>
          <ul className="mt-1">
            {oneFamily.news.map((item) => (
              <li key={item.urlFact}>
                <ExternalLink urlFact={item.urlFact}>{item.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
