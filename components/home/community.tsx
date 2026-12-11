import { FactList } from "@/components/site/fact-lists";
import { Photo } from "@/components/site/photo";
import { ArrowLink, Lead, Section, SectionHeading } from "@/components/site/section";
import { community } from "@/content/home";
import { photoProps } from "@/content/photos";

/** Section 8: real people, so the place feels inhabited. */
export function Community() {
  return (
    <Section aria-labelledby="community-heading">
      <SectionHeading id="community-heading">{community.headline}</SectionHeading>
      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
        <Photo {...photoProps(community.photo)} aspect="16/9" className="lg:col-span-8" />
        <div className="lg:col-span-4">
          <FactList k="meetups" />
          <Lead copy={community.spokenWith} className="mt-6" />
          <ArrowLink href={community.primary.href} className="mt-6">
            {community.primary.label}
          </ArrowLink>
        </div>
      </div>
    </Section>
  );
}
