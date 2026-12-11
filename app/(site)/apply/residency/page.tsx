import { Container } from "@/components/site/container";
import { MaybeTbc } from "@/components/site/fact";
import { PageHeader } from "@/components/site/section";
import { applyForms, formComingNote } from "@/content/apply";
import { pageMetadata } from "@/lib/seo/metadata";

const page = applyForms.residency;

export const metadata = pageMetadata(page);

export default function ApplyResidencyPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Container className="py-12">
        <p className="max-w-form">
          <MaybeTbc value={formComingNote} />
        </p>
      </Container>
    </>
  );
}
