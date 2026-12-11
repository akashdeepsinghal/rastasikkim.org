import { ApplyBand } from "@/components/site/apply-band";
import { FactChips, StageLadder } from "@/components/site/fact-lists";
import { Photo } from "@/components/site/photo";
import { CopyRow, Rows } from "@/components/site/rows";
import { ArrowLink, PageHeader } from "@/components/site/section";
import { localFounders as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ ...page, ownOgImage: true });

export default function LocalFoundersPage() {
  return (
    <>
      <PageHeader path={page.path} eyebrow={page.eyebrow} title={page.heading} intro={page.intro}>
        <ArrowLink href={page.callback.href} className="mt-6">
          {page.callback.label}
        </ArrowLink>
      </PageHeader>
      <Rows>
        <CopyRow section={page.who} />
        <CopyRow section={page.desks}>
          <h3 className="mt-8 font-sans text-small font-semibold">Support desks</h3>
          <FactChips k="desks" className="mt-3" />
          <h3 className="mt-8 font-sans text-small font-semibold">Growth tracks</h3>
          <FactChips k="tracks" className="mt-3" />
        </CopyRow>
        <CopyRow section={page.progress}>
          <StageLadder className="mt-8" />
        </CopyRow>
        <CopyRow section={page.month} />
        <CopyRow section={page.expected} />
        <CopyRow section={page.met}>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <Photo subject="local founders at a RASTA meetup" aspect="3/2" />
            <Photo subject="a local founder with a desk mentor" aspect="3/2" />
          </div>
        </CopyRow>
      </Rows>
      <ApplyBand door={page.door} />
    </>
  );
}
