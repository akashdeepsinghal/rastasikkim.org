import { Suspense } from "react";

import { ApplicationLoader } from "@/components/forms/application-loader";
import { Container } from "@/components/site/container";
import { PageHeader } from "@/components/site/section";
import { applyForms } from "@/content/apply";
import { pageMetadata } from "@/lib/seo/metadata";

const page = applyForms.residency;

export const metadata = pageMetadata(page);

export default function ApplyResidencyPage() {
  return (
    <>
      <PageHeader title={page.heading} intro={page.intro} />
      <Suspense
        fallback={
          <Container className="py-12">
            <p className="text-ink-soft">Loading your application…</p>
          </Container>
        }
      >
        <ApplicationLoader type="residency" />
      </Suspense>
    </>
  );
}
