import { CopyRow, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { privacy as page } from "@/content/legal";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

export default function PrivacyPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro}>
        <p className="mt-6 text-small text-ink-soft">
          Last updated <time dateTime={page.lastUpdated}>{formatDate(page.lastUpdated)}</time>
        </p>
      </PageHeader>
      <Rows>
        {page.sections.map((section) => (
          <CopyRow key={section.heading} section={section} />
        ))}
      </Rows>
    </>
  );
}
