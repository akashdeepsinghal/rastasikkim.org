import { Container } from "@/components/site/container";
import { Fact } from "@/components/site/fact";
import { ArrowLink, PageHeader } from "@/components/site/section";
import { applyForms, residencyOpeningSoon as soon } from "@/content/apply";
import { factText } from "@/content/facts";
import { pageMetadata } from "@/lib/seo/metadata";

const page = applyForms.residency;

export const metadata = pageMetadata(page);

/** Residency applications are not open yet: say so plainly, and how to hear when they do. */
export default function ApplyResidencyPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Container className="py-12 md:py-16">
        <div className="max-w-form rounded-lg border border-line bg-cream p-6 md:p-8">
          <p className="inline-flex rounded-full border border-teal px-3 py-1 text-small font-medium text-teal">
            {soon.status}
          </p>
          <h2 className="mt-4 text-h3">{soon.heading}</h2>
          <p className="mt-3">{soon.text}</p>
          <p className="mt-3">
            To hear when they open, write to{" "}
            <a
              href={`mailto:${factText("contactEmail")}`}
              className="text-teal underline underline-offset-4"
            >
              <Fact k="contactEmail" />
            </a>
            .
          </p>
        </div>
        <ArrowLink href={soon.more.href} className="mt-8">
          {soon.more.label}
        </ArrowLink>
      </Container>
    </>
  );
}
