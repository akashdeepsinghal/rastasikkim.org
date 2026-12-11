import { ApplyBand } from "@/components/site/apply-band";
import { Rich } from "@/components/site/rich";
import { Row, Rows } from "@/components/site/rows";
import { PageHeader, Prose } from "@/components/site/section";
import { contact as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

export default function ContactPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Rows>
        <Row heading="Write or call">
          <ul className="space-y-2">
            <li>
              <Rich copy={page.email} />
            </li>
            <li>
              <Rich copy={page.phone} />
            </li>
          </ul>
        </Row>
        <Row heading="Send a message">
          <Prose paragraphs={[page.form]} />
        </Row>
      </Rows>
      <ApplyBand />
    </>
  );
}
