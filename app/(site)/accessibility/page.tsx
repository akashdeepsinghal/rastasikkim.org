import { CopyRow, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { accessibility as page } from "@/content/legal";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

export default function AccessibilityPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Rows>
        {page.sections.map((section) => (
          <CopyRow key={section.heading} section={section} />
        ))}
      </Rows>
    </>
  );
}
