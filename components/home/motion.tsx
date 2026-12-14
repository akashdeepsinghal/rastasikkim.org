import { Reveal, RevealItem } from "@/components/motion/reveal";
import { delayStep } from "@/components/motion/tokens";
import { Fact } from "@/components/site/fact";
import { Photo } from "@/components/site/photo";
import { Section, SectionHeading } from "@/components/site/section";
import { motion } from "@/content/home";
import { photoProps } from "@/content/photos";

/** Section 8: what has already happened, with real people in the photo. */
export function Motion() {
  return (
    <Section id="already-in-motion" tone="cream" aria-labelledby="motion-heading">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        <div className="lg:col-span-5">
          <Reveal>
            <SectionHeading id="motion-heading">{motion.headline}</SectionHeading>
            <div className="mt-6 max-w-text space-y-4 text-body text-ink">
              {motion.paragraphs.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </Reveal>
          <Reveal as="ul" stagger className="mt-8 divide-y divide-line border-y border-line">
            {motion.activities.map((activity) => (
              <RevealItem as="li" key={activity.name} className="py-4">
                <h3 className="font-sans text-body font-semibold">{activity.name}</h3>
                <p className="mt-1 text-ink-soft">{activity.detail}</p>
              </RevealItem>
            ))}
          </Reveal>
          <Reveal as="p" className="mt-8 font-serif text-h3 leading-snug text-wine">
            <Fact k={motion.highlight.fact} /> {motion.highlight.label}.
          </Reveal>
        </div>
        <Reveal as="figure" delay={delayStep} className="lg:col-span-7">
          <Photo
            {...photoProps(motion.photo)}
            aspect="4/3"
            sizes="(min-width: 1200px) 670px, (min-width: 1024px) 56vw, calc(100vw - 48px)"
          />
          <figcaption className="mt-3 text-small text-ink-soft">{motion.caption}</figcaption>
        </Reveal>
      </div>
    </Section>
  );
}
