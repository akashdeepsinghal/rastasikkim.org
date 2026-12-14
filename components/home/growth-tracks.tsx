import { Reveal, RevealItem } from "@/components/motion/reveal";
import { staggerSlow } from "@/components/motion/tokens";
import { Tbc } from "@/components/site/fact";
import { Eyebrow, Lead, Section, SectionHeading } from "@/components/site/section";
import { TrackTabs } from "@/components/home/track-tabs";
import { factItems, facts, tbc } from "@/content/facts";
import { tracks } from "@/content/home";
import { sectionIds } from "@/content/site";

/**
 * The six growth stages. On wide screens, a staircase: each step a little higher than
 * the last. Below that, a vertical climb: numbered points on a line, each a little
 * more filled than the last. One list either way, so the content is never repeated.
 * As it scrolls into view the climb builds itself: each step rises in turn, the
 * staircase grows up from the ground and the line down the phone layout draws on.
 */
function StageClimb() {
  const stages = factItems("stages");
  if (!stages) return <Tbc>{tbc(facts.stages.label)}</Tbc>;
  const last = stages.length - 1;
  return (
    <Reveal
      as="ol"
      stagger={staggerSlow}
      className="max-w-text lg:grid lg:max-w-none lg:grid-cols-6 lg:items-end lg:gap-x-2"
    >
      {stages.map((stage, i) => (
        <RevealItem
          as="li"
          key={stage}
          className="relative flex items-center gap-4 pb-6 last:pb-0 lg:flex-col lg:items-stretch lg:gap-0 lg:pb-0"
        >
          {/* Narrow screens: the line joining this point to the next. */}
          {i < last ? (
            <RevealItem
              as="span"
              effect="grow"
              aria-hidden
              className="absolute top-9 bottom-1 left-4 w-0.5 origin-top -translate-x-1/2 bg-teal/30 lg:hidden"
            />
          ) : null}
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-teal font-serif text-small font-semibold lg:hidden"
            style={
              i === last
                ? { backgroundColor: "var(--color-teal)", color: "var(--color-paper)" }
                : {
                    backgroundColor: `color-mix(in oklab, var(--color-teal) ${i * 7}%, var(--color-paper))`,
                    color: "var(--color-teal)",
                  }
            }
          >
            {i + 1}
          </span>
          <span className="flex flex-col">
            <span className="sr-only text-small text-ink-soft lg:not-sr-only">
              Stage {i + 1}
              <span className="sr-only">: </span>
            </span>
            <span className="font-medium">{stage}</span>
          </span>
          {/* Wide screens: the step itself. */}
          <RevealItem
            as="span"
            effect="grow"
            aria-hidden
            className="mt-3 hidden origin-bottom border-t-2 border-teal bg-teal/10 lg:block"
            style={{ height: `${12 + i * 14}px` }}
          />
        </RevealItem>
      ))}
    </Reveal>
  );
}

/** Section 5: five growth tracks (where a business stands) and six stages (how far it has climbed). */
export function GrowthTracks() {
  // Show only tracks the facts register confirms, in its order.
  const confirmed = factItems("tracks") ?? [];
  const items = confirmed
    .map((name) => tracks.items.find((t) => t.name === name))
    .filter((t): t is (typeof tracks.items)[number] => t !== undefined);

  return (
    <Section
      id={sectionIds.tracks}
      aria-labelledby="tracks-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <Reveal>
        <Eyebrow>{tracks.eyebrow}</Eyebrow>
        <SectionHeading id="tracks-heading" className="mt-3">
          {tracks.headline}
        </SectionHeading>
        <Lead copy={tracks.intro} className="mt-6" />
      </Reveal>
      <Reveal className="mt-12">
        <TrackTabs tracks={items} challengesLabel={tracks.challengesLabel} />
      </Reveal>
      <div className="mt-16 border-t border-line pt-10 md:mt-20">
        <Reveal>
          <h3 className="text-h3">{tracks.stagesHeading}</h3>
          <p className="mt-3 max-w-text text-ink-soft">{tracks.stagesIntro}</p>
        </Reveal>
        <div className="mt-8">
          <StageClimb />
        </div>
      </div>
    </Section>
  );
}
