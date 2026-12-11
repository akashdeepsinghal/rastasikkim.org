import { ApplyBand } from "@/components/site/apply-band";
import { InPageNav } from "@/components/site/in-page-nav";
import { CopyRow, GlanceList, Row, Rows } from "@/components/site/rows";
import { CopyList, PageHeader, Prose } from "@/components/site/section";
import { residency as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ ...page, ownOgImage: true });

export default function ResidencyPage() {
  const who = page.whoShouldApply;
  return (
    <>
      <PageHeader path={page.path} eyebrow={page.eyebrow} title={page.heading} intro={page.intro} />
      <InPageNav
        links={[page.glance, page.week, page.youGet, page.youGive, page.whoShouldApply].map(
          (s) => ({
            id: s.id,
            label: s.heading,
          }),
        )}
      />
      <Rows>
        <Row id={page.glance.id} heading={page.glance.heading}>
          <GlanceList rows={page.glance.rows.map((r) => ({ label: r.label, value: [r.value] }))} />
        </Row>
        <CopyRow section={page.week} />
        <CopyRow section={page.youGet} />
        <CopyRow section={page.youGive} />
        <Row id={who.id} heading={who.heading}>
          <div className="grid gap-8 md:grid-cols-2">
            {[who.goodFit, who.notAFit].map((group) => (
              <div key={group.heading}>
                <h3 className="text-h4">{group.heading}</h3>
                <CopyList items={group.items} className="mt-4" />
              </div>
            ))}
          </div>
          <Prose paragraphs={[who.international]} className="mt-8" />
        </Row>
      </Rows>
      <ApplyBand door={page.door} />
    </>
  );
}
