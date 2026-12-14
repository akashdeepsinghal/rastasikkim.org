import { StoryTimeline } from "@/components/home/story";
import { JsonLd } from "@/components/seo/json-ld";
import { ApplyBand } from "@/components/site/apply-band";
import { CopyRow, GlanceList, Row, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { about as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";
import { organizationSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata(page);

export default function AboutPage() {
  return (
    <>
      <JsonLd data={organizationSchema()} />
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Rows>
        <Row id="at-a-glance" heading={page.glance.heading}>
          <GlanceList rows={page.glance.rows} />
        </Row>
        <CopyRow section={page.story}>
          <div className="mt-10">
            <StoryTimeline />
          </div>
        </CopyRow>
        <CopyRow section={page.governance} />
        <CopyRow section={page.partners} />
      </Rows>
      <ApplyBand />
    </>
  );
}
