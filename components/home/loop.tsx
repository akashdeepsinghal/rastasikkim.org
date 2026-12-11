import { Lead, Section, SectionHeading } from "@/components/site/section";
import { loop } from "@/content/home";

/** A minimal circle: ink lines, three points, arrowheads. Decorative; the list carries the content. */
function LoopDiagram() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 200"
      className="mx-auto size-48 text-ink md:size-56"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <circle cx="100" cy="100" r="80" strokeOpacity="0.35" />
      {[0, 120, 240].map((angle, i) => (
        <g key={angle} transform={`rotate(${angle} 100 100)`}>
          <circle cx="100" cy="20" r="14" fill="var(--color-paper)" />
          <text
            x="100"
            y="25"
            textAnchor="middle"
            fontSize="14"
            fill="currentColor"
            stroke="none"
            transform={`rotate(${-angle} 100 20)`}
          >
            {i + 1}
          </text>
          <path d="M169.6 50.6 L169.3 60 L161 55.6" />
        </g>
      ))}
    </svg>
  );
}

/** Section 6: the loop between the three doors. */
export function Loop() {
  return (
    <Section aria-labelledby="loop-heading">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5">
          <SectionHeading id="loop-heading">{loop.headline}</SectionHeading>
          <Lead copy={loop.intro} className="mt-6" />
        </div>
        <div className="grid gap-8 sm:grid-cols-[auto_1fr] sm:items-center lg:col-span-7">
          <LoopDiagram />
          <ol className="space-y-6">
            {loop.steps.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink font-serif"
                >
                  {i + 1}
                </span>
                <span className="pt-1">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Section>
  );
}
