import Link from "next/link";

import { FactChips, StageLadder } from "@/components/site/fact-lists";
import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import {
  ArrowLink,
  CopyList,
  Eyebrow,
  Lead,
  Section,
  SectionHeading,
} from "@/components/site/section";
import { LastUpdated, StatusTag } from "@/components/site/status-tag";
import { Button } from "@/components/ui/button";
import type { Cta } from "@/content/copy";
import { build, grow, host } from "@/content/home";

function Actions({ primary, secondary }: { primary: Cta; secondary: Cta }) {
  return (
    <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
      <Button asChild>
        <Link href={primary.href}>{primary.label}</Link>
      </Button>
      <ArrowLink href={secondary.href}>{secondary.label}</ArrowLink>
    </div>
  );
}

/** Section 3: local founders. */
export function Grow() {
  return (
    <Section tone="cream" aria-labelledby="grow-heading">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Eyebrow>{grow.eyebrow}</Eyebrow>
          <SectionHeading id="grow-heading" className="mt-3">
            {grow.headline}
          </SectionHeading>
          <Lead copy={grow.supporting} className="mt-6" />
          <h3 className="mt-10 font-sans text-small font-semibold text-ink">{grow.desksLabel}</h3>
          <FactChips k="desks" className="mt-3" />
        </div>
        <Photo subject={grow.photo} aspect="4/3" className="lg:col-span-5" />
      </div>
      <h3 className="mt-12 font-sans text-small font-semibold text-ink">{grow.ladderLabel}</h3>
      <StageLadder className="mt-4" />
      <Actions primary={grow.primary} secondary={grow.secondary} />
    </Section>
  );
}

/** Section 4: the founders' residency, with the two-way deal stated plainly. */
export function Build() {
  return (
    <Section aria-labelledby="build-heading">
      <Eyebrow>{build.eyebrow}</Eyebrow>
      <SectionHeading id="build-heading" className="mt-3">
        <Rich copy={build.headline} />
      </SectionHeading>
      <Lead copy={build.supporting} className="mt-6" />
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {[build.youGet, build.youGive].map((column) => (
          <div key={column.title} className="border-t border-line pt-6">
            <h3 className="text-h4">{column.title}</h3>
            <CopyList items={column.items} className="mt-4" />
          </div>
        ))}
      </div>
      <h3 className="mt-12 font-sans text-small font-semibold text-ink">{build.facilitiesLabel}</h3>
      <ul className="mt-4 grid gap-6 md:grid-cols-3">
        {build.facilities.map((facility) => (
          <li key={facility.name}>
            <Photo subject={facility.photo} aspect="3/2" />
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium">{facility.name}</span>
              <StatusTag k={facility.status} />
            </div>
            <LastUpdated k={facility.status} />
          </li>
        ))}
      </ul>
      <Actions primary={build.primary} secondary={build.secondary} />
    </Section>
  );
}

/** Section 5: homestay owners. */
export function Host() {
  return (
    <Section tone="cream" aria-labelledby="host-heading">
      <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
        <Photo subject={host.photo} aspect="3/4" className="lg:col-span-5" />
        <div className="lg:col-span-7">
          <Eyebrow>{host.eyebrow}</Eyebrow>
          <SectionHeading id="host-heading" className="mt-3">
            {host.headline}
          </SectionHeading>
          <Lead copy={host.supporting} className="mt-6" />
          <CopyList items={host.training} className="mt-8" />
          <p className="mt-8 max-w-text text-small text-ink-soft">
            <Rich copy={host.yakten} />
          </p>
          <Actions primary={host.primary} secondary={host.secondary} />
        </div>
      </div>
    </Section>
  );
}
