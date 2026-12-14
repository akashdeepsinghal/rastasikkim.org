import { Reveal, RevealItem } from "@/components/motion/reveal";
import { Photo } from "@/components/site/photo";
import { Section, SectionHeading } from "@/components/site/section";
import { founders } from "@/content/home";
import { photoProps } from "@/content/photos";

/** Section 3: why RASTA exists, in the founders' own terms. */
export function Founders() {
  return (
    <Section aria-labelledby="founders-heading">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <Reveal className="order-2 lg:order-1 lg:col-span-5">
          <Photo
            {...photoProps(founders.photo)}
            aspect="4/3"
            sizes="(min-width: 1200px) 470px, (min-width: 1024px) 40vw, calc(100vw - 48px)"
          />
        </Reveal>
        <Reveal stagger className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
          <RevealItem>
            <SectionHeading id="founders-heading">{founders.headline}</SectionHeading>
            <div className="mt-6 max-w-text space-y-4 text-body text-ink">
              {founders.paragraphs.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </RevealItem>
          <RevealItem
            as="p"
            className="mt-8 max-w-text border-l-2 border-teal pl-5 font-serif text-h3 leading-snug text-ink"
          >
            {founders.pullQuote}
          </RevealItem>
          <RevealItem as="p" className="mt-8 max-w-text text-body text-ink-soft">
            {founders.closing}
          </RevealItem>
        </Reveal>
      </div>
    </Section>
  );
}
