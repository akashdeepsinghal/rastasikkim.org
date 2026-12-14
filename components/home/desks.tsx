import { Reveal, RevealItem } from "@/components/motion/reveal";
import { Tbc } from "@/components/site/fact";
import { Rich } from "@/components/site/rich";
import { Eyebrow, Section, SectionHeading } from "@/components/site/section";
import { factItems, facts, tbc } from "@/content/facts";
import { desks } from "@/content/home";
import { sectionIds } from "@/content/site";

/** Section 6: the seven support desks, as a numbered editorial list rather than an icon grid. */
export function Desks() {
  const names = factItems("desks");
  const details: Record<string, string> = desks.details;
  return (
    <Section
      id={sectionIds.desks}
      tone="cream"
      aria-labelledby="desks-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-4">
          <Eyebrow>
            <Rich copy={desks.eyebrow} />
          </Eyebrow>
          <SectionHeading id="desks-heading" className="mt-3">
            {desks.headline}
          </SectionHeading>
          <p className="mt-6 text-body text-ink-soft">{desks.intro}</p>
        </Reveal>
        {names ? (
          <Reveal as="ol" stagger className="grid gap-x-8 sm:grid-cols-2 lg:col-span-8">
            {names.map((name, i) => (
              <RevealItem as="li" key={name} className="flex gap-4 border-t border-line py-6">
                <span aria-hidden className="w-7 shrink-0 font-serif text-h4 text-teal">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-h4 font-semibold">{name}</h3>
                  {details[name] ? <p className="mt-2 text-ink-soft">{details[name]}</p> : null}
                </div>
              </RevealItem>
            ))}
          </Reveal>
        ) : (
          <Tbc>{tbc(facts.desks.label)}</Tbc>
        )}
      </div>
    </Section>
  );
}
