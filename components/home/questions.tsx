import { Reveal } from "@/components/motion/reveal";
import { delayStep } from "@/components/motion/tokens";
import { FaqList } from "@/components/site/faq-list";
import { ArrowLink, Section, SectionHeading } from "@/components/site/section";
import { homeFaq } from "@/content/faq";
import { questions } from "@/content/home";
import { sectionIds } from "@/content/site";

/**
 * Section 12: the questions founders in Sikkim ask, right before the final ask. On wide
 * screens the heading holds the left columns, pinned below the header, while the list
 * fills the right.
 */
export function Questions() {
  return (
    <Section
      id={sectionIds.faq}
      tone="cream"
      aria-labelledby="questions-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:sticky lg:top-32 lg:col-span-4 lg:self-start">
          <SectionHeading id="questions-heading">{questions.headline}</SectionHeading>
        </Reveal>
        <div className="lg:col-span-8">
          <Reveal delay={delayStep}>
            <FaqList items={homeFaq} />
          </Reveal>
          <ArrowLink href={questions.more.href} className="mt-8">
            {questions.more.label}
          </ArrowLink>
        </div>
      </div>
    </Section>
  );
}
