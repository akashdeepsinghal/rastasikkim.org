import Link from "next/link";

import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { Section, SectionHeading } from "@/components/site/section";
import { doors } from "@/content/home";
import { photoProps } from "@/content/photos";

/** The two paths, side by side, so each reader finds theirs in five seconds. */
export function Doors() {
  return (
    <Section id="paths" aria-labelledby="paths-heading" className="scroll-mt-20">
      <SectionHeading id="paths-heading">{doors.headline}</SectionHeading>
      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {doors.panels.map((panel) => {
          const { credit, ...photo } = photoProps(panel.photo);
          return (
            <li key={panel.door}>
              <Link
                href={panel.href}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-paper transition-colors duration-150 hover:border-ink-soft"
              >
                {/* The credit goes in the card text, so both cards line up under their photos. */}
                <Photo
                  {...photo}
                  aspect="3/2"
                  frameClassName="rounded-none border-0"
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
                <div className="flex flex-1 flex-col p-6">
                  <span className="font-serif text-h3">{panel.name}</span>
                  <span className="mt-2 text-small font-semibold tracking-wide text-teal uppercase">
                    <Rich copy={panel.detail} />
                  </span>
                  <span className="mt-3 text-ink-soft">
                    <Rich copy={panel.line} />
                  </span>
                  <span className="mt-6 font-medium text-teal group-hover:underline">
                    Find out more <span aria-hidden>→</span>
                  </span>
                  {credit ? <span className="mt-4 text-small text-ink-soft">{credit}</span> : null}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
