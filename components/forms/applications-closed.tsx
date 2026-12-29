import { toTimelineItem } from "@/components/home/timeline";
import { TimelineList, type TimelineItem } from "@/components/home/timeline-list";
import { Fact } from "@/components/site/fact";
import { PageHeader, Section, SectionHeading } from "@/components/site/section";
import { applicationsClosedPage as page, applyForms } from "@/content/apply";
import { factText } from "@/content/facts";
import { timeline } from "@/content/home";
import { addDays, parseDateSpan } from "@/lib/format";

/**
 * Every date from opening to the summit. Review runs from the day after the deadline to the
 * day before results, so "Now" moves on by itself.
 */
function closedTimeline(): TimelineItem[] {
  const deadline = parseDateSpan(factText("applicationDeadline"));
  const results = parseDateSpan(factText("resultsDate"));
  const opened = parseDateSpan(factText("applicationsOpenDate"));
  const ahead = timeline.milestones.slice(
    timeline.milestones.findIndex((m) => m.date === "resultsDate"),
  );
  return [
    {
      label: page.opened,
      when: factText("applicationsOpenDate"),
      start: opened?.start ?? null,
      end: opened?.end ?? null,
    },
    {
      label: page.closed,
      when: factText("applicationDeadline"),
      start: deadline?.start ?? null,
      end: deadline?.end ?? null,
    },
    {
      label: page.reviewing,
      when: `Until ${factText("resultsDate")}`,
      start: deadline ? addDays(deadline.end, 1) : null,
      end: results ? addDays(results.start, -1) : null,
    },
    ...ahead.map(toTimelineItem),
  ];
}

/** /apply for anyone with no application, once applications have closed. */
export function ApplicationsClosed() {
  const email = factText("contactEmail");
  return (
    <>
      <PageHeader path={applyForms.local.path} title={page.heading} intro={page.intro} />
      <Section aria-labelledby="closed-timeline-heading">
        <SectionHeading id="closed-timeline-heading">{page.timelineHeading}</SectionHeading>
        <div className="mt-12">
          <TimelineList items={closedTimeline()} />
        </div>
        <div className="mt-16 max-w-text border-t border-line pt-10">
          <h2 className="text-h3">{page.missed.heading}</h2>
          <p className="mt-3">
            {page.missed.text}{" "}
            <a href={`mailto:${email}`} className="text-teal underline underline-offset-4">
              <Fact k="contactEmail" />
            </a>
            .
          </p>
        </div>
      </Section>
    </>
  );
}
