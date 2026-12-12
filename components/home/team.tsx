import { ExternalLink } from "@/components/home/external-link";
import { LogoImage } from "@/components/home/logo-image";
import { Rich } from "@/components/site/rich";
import { Eyebrow, Lead, Section, SectionHeading } from "@/components/site/section";
import { team } from "@/content/home";
import { sectionIds } from "@/content/site";

/**
 * Section 11. A collective introduction: no names, photos or bios appear until the
 * team confirms them, and there are no placeholder cards.
 */
export function Team() {
  return (
    <Section
      id={sectionIds.team}
      aria-labelledby="team-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <Eyebrow>{team.eyebrow}</Eyebrow>
      <SectionHeading id="team-heading" className="mt-3">
        {team.headline}
      </SectionHeading>
      <Lead copy={team.intro} className="mt-6" />
      <ul className="mt-12 grid gap-4 md:grid-cols-2">
        {team.groups.map((group) => (
          <li key={group.name} className="flex gap-6 rounded-lg border border-line p-6">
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
          </li>
        ))}
      </ul>
    </Section>
  );
}
