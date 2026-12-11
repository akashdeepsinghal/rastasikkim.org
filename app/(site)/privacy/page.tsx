import { Rich } from "@/components/site/rich";
import { CopyRow, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { privacy as page } from "@/content/legal";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

export default function PrivacyPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro}>
        {page.review ? (
          <p className="mt-6 text-small">
            <Rich copy={page.review} />
          </p>
        ) : null}
      </PageHeader>
      <Rows>
        {page.sections.map((section) => (
          <CopyRow key={section.heading} section={section} />
        ))}
      </Rows>
    </>
  );
}
