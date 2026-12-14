import { ExternalLink } from "@/components/home/external-link";
import { LogoImage } from "@/components/home/logo-image";
import { Reveal, RevealItem } from "@/components/motion/reveal";
import { staggerSlow } from "@/components/motion/tokens";
import { Rich } from "@/components/site/rich";
import { Eyebrow, Lead, Section, SectionHeading } from "@/components/site/section";
import { partners } from "@/content/home";
import { sectionIds } from "@/content/site";
import { cn } from "@/lib/utils";

/**
 * Section 11. The partner organisations behind RASTA. Team members' names, photos and
 * bios get their own section once the team confirms them; no placeholder cards.
 */
export function Partners() {
  return (
    <Section
      id={sectionIds.partners}
      aria-labelledby="partners-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <Reveal>
        <Eyebrow>{partners.eyebrow}</Eyebrow>
        <SectionHeading id="partners-heading" className="mt-3">
          {partners.headline}
        </SectionHeading>
        <Lead copy={partners.intro} className="mt-6" />
      </Reveal>
      <Reveal as="ul" stagger={staggerSlow} className="mt-12 grid gap-4 md:grid-cols-2">
        {partners.groups.map((group, i, all) => (
          <RevealItem
            as="li"
            key={group.name}
            className={cn(
              "flex gap-6 rounded-lg border border-line p-6",
              // An odd last card spans the row, so the grid has no gap.
              all.length % 2 === 1 && i === all.length - 1 && "md:col-span-2",
            )}
          >
            <div className="flex flex-1 flex-col">
              <h3 className="text-h4 font-semibold">{group.name}</h3>
              <p className="mt-2 text-ink-soft">
                <Rich copy={group.role} />
              </p>
              {"link" in group && group.link ? (
                <ExternalLink urlFact={group.link.urlFact} className="mt-3 self-start">
                  {group.link.label}
                </ExternalLink>
              ) : null}
            </div>
            {"logo" in group && group.logo ? (
              <LogoImage logo={group.logo} className="h-20 self-start" />
            ) : null}
          </RevealItem>
        ))}
      </Reveal>
    </Section>
  );
}
