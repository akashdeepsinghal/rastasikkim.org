import Link from "next/link";

import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { Section, SectionHeading } from "@/components/site/section";
import { doors } from "@/content/home";

/** Section 2. Three equal panels so each reader finds their path in five seconds. */
export function Doors() {
  return (
    <Section id="paths" aria-labelledby="paths-heading" className="scroll-mt-20">
      <SectionHeading id="paths-heading">{doors.headline}</SectionHeading>
      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {doors.panels.map((panel) => (
          <li key={panel.door}>
            <Link
              href={panel.href}
              className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-paper transition-colors duration-150 hover:border-ink-soft"
            >
              <Photo subject={panel.photo} aspect="3/2" className="rounded-none border-0" />
              <div className="flex flex-1 flex-col p-6">
                <span className="text-small font-semibold tracking-wide text-teal uppercase">
                  {panel.audience}
                </span>
                <span className="mt-2 font-serif text-h3">{panel.name}</span>
                <span className="mt-3 text-ink-soft">
                  <Rich copy={panel.line} />
                </span>
                <span className="mt-6 font-medium text-teal group-hover:underline">
                  Find out more <span aria-hidden>→</span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
