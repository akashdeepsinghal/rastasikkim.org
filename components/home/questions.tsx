import { FaqList } from "@/components/site/faq-list";
import { ArrowLink, Section, SectionHeading } from "@/components/site/section";
import { homeFaq } from "@/content/faq";
import { questions } from "@/content/home";

/** Section 9: two questions per door, right before the final ask. */
export function Questions() {
  return (
    <Section tone="cream" aria-labelledby="questions-heading">
      <SectionHeading id="questions-heading">{questions.headline}</SectionHeading>
      <div className="mt-10">
        <FaqList items={homeFaq} />
      </div>
      <ArrowLink href={questions.primary.href} className="mt-8">
        {questions.primary.label}
      </ArrowLink>
    </Section>
  );
}
