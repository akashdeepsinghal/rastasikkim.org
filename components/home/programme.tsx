import { Rich } from "@/components/site/rich";
import { ArrowLink, Eyebrow, Lead, Section, SectionHeading } from "@/components/site/section";
import { programme } from "@/content/home";
import { sectionIds } from "@/content/site";

/** Section 4: what selected founders get, in plain words. */
export function Programme() {
  return (
    <Section
      id={sectionIds.programme}
      tone="cream"
      aria-labelledby="programme-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <Eyebrow>{programme.eyebrow}</Eyebrow>
      <SectionHeading id="programme-heading" className="mt-3">
        {programme.headline}
      </SectionHeading>
      <Lead copy={programme.intro} className="mt-6" />
      <ol className="mt-12 grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {programme.items.map((item, i) => (
          <li key={item.title} className="border-t-2 border-ink pt-5">
            <span aria-hidden className="font-serif text-h4 text-teal">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-2 text-h4 font-semibold">{item.title}</h3>
            <p className="mt-3 text-ink-soft">
              <Rich copy={item.text} />
            </p>
            {item.topics ? (
              <ul className="mt-4 flex flex-wrap gap-2">
                {item.topics.map((topic) => (
                  <li
                    key={topic}
                    className="rounded-full border border-line bg-paper px-3 py-1 text-small text-ink"
                  >
                    {topic}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
      <ArrowLink href={programme.more.href} className="mt-12">
        {programme.more.label}
      </ArrowLink>
    </Section>
  );
}
