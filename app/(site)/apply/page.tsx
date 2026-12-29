import { Suspense } from "react";

import { ApplicationLoader } from "@/components/forms/application-loader";
import { ApplicationsClosed } from "@/components/forms/applications-closed";
import { Container } from "@/components/site/container";
import { Fact } from "@/components/site/fact";
import { PageHeader } from "@/components/site/section";
import { applyForms } from "@/content/apply";
import { factText } from "@/content/facts";
import { pageMetadata } from "@/lib/seo/metadata";

const page = applyForms.local;

export const metadata = pageMetadata(page);

/** Shown under every step, for founders who would rather talk than type. */
function TalkToUs() {
  const phone = factText("contactPhone");
  const email = factText("contactEmail");
  return (
    <p className="text-small text-ink-soft">
      Prefer to talk? Call{" "}
      <a
        href={`tel:${phone.replace(/[^+\d]/g, "")}`}
        className="text-teal underline underline-offset-4"
      >
        <Fact k="contactPhone" />
      </a>{" "}
      or write to{" "}
      <a href={`mailto:${email}`} className="text-teal underline underline-offset-4">
        <Fact k="contactEmail" />
      </a>
      , and the team will help you apply.
    </p>
  );
}

/** The heading waits for the session too: it differs for new visitors once applications close. */
export default function ApplyPage() {
  return (
    <Suspense
      fallback={
        <Container className="py-16 md:py-24">
          <p className="text-ink-soft">Loading…</p>
        </Container>
      }
    >
      <ApplicationLoader
        type="local"
        header={<PageHeader path={page.path} title={page.heading} intro={page.intro} />}
        closed={<ApplicationsClosed />}
        aside={<TalkToUs />}
      />
    </Suspense>
  );
}
