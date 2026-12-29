import { TimelineList, type TimelineItem } from "@/components/home/timeline-list";
import { Reveal } from "@/components/motion/reveal";
import { Eyebrow, Section, SectionHeading } from "@/components/site/section";
import { factText, isTbc } from "@/content/facts";
import { timeline, type Milestone } from "@/content/home";
import { sectionIds } from "@/content/site";
import { copyText } from "@/lib/copy";
import { parseDateSpan, parseMonthSpan } from "@/lib/format";

/** A milestone with its dates read from content/facts.ts. */
export function toTimelineItem(m: Milestone): TimelineItem {
  const when = factText(m.date);
  const span = isTbc(when) ? null : (parseDateSpan(when) ?? parseMonthSpan(when));
  const from = m.from ? parseDateSpan(factText(m.from))?.start : undefined;
  const until = m.until ? factText(m.until) : null;
  const end = until && !isTbc(until) ? parseDateSpan(until)?.end : span?.end;
  return {
    label: m.label,
    when,
    detail: m.detail ? copyText(m.detail) : undefined,
    start: span ? (from ?? (m.dayToBeNamed ? span.end : span.start)) : null,
    end: span ? (end ?? null) : null,
  };
}

/** Section 7: the canonical programme dates, all from content/facts.ts. */
export function Timeline() {
  const items = timeline.milestones.map(toTimelineItem);

  return (
    <Section
      id={sectionIds.timeline}
      aria-labelledby="timeline-heading"
      className="scroll-mt-16 md:scroll-mt-20"
    >
      <Reveal>
        <Eyebrow>{timeline.eyebrow}</Eyebrow>
        <SectionHeading id="timeline-heading" className="mt-3">
          {timeline.headline}
        </SectionHeading>
      </Reveal>
      <div className="mt-12">
        <TimelineList items={items} />
      </div>
    </Section>
  );
}
