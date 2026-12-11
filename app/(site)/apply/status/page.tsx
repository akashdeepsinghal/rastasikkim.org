import { Container } from "@/components/site/container";
import { MaybeTbc } from "@/components/site/fact";
import { PageHeader } from "@/components/site/section";
import { applyStatusPage as page } from "@/content/apply";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ ...page, noIndex: true });

export default function ApplyStatusPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Container className="py-12">
        <p className="max-w-form">
          <MaybeTbc value="[TBC: application status, built after sign-in]" />
        </p>
      </Container>
    </>
  );
}
