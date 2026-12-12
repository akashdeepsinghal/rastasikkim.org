import { FaqList } from "@/components/site/faq-list";
import { ArrowLink, Section, SectionHeading } from "@/components/site/section";
import { homeFaq } from "@/content/faq";
import { questions } from "@/content/home";
import { sectionIds } from "@/content/site";

/** Section 12: the questions founders in Sikkim ask, right before the final ask. */
export function Questions() {
  return (
    <Section
      id={sectionIds.faq}
      tone="cream"
      aria-labelledby="questions-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <SectionHeading id="questions-heading">{questions.headline}</SectionHeading>
      <div className="mt-10">
        <FaqList items={homeFaq} />
      </div>
      <ArrowLink href={questions.more.href} className="mt-8">
        {questions.more.label}
      </ArrowLink>
    </Section>
  );
}
