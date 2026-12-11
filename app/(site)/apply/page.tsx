import Link from "next/link";
import { Suspense } from "react";

import { MyApplications } from "@/components/forms/my-applications";
import { Container } from "@/components/site/container";
import { PageHeader } from "@/components/site/section";
import { applyChoices, applyPage as page } from "@/content/apply";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

/** The three-way choice, so no one fills in the wrong form (plan section D). */
export default function ApplyPage() {
  return (
    <>
      <PageHeader title={page.heading} intro={page.intro} />
      <Container className="space-y-12 py-12 md:py-16">
        <Suspense fallback={null}>
          <MyApplications heading="Continue where you left off" />
        </Suspense>
        <ul className="grid gap-4 md:grid-cols-3">
          {applyChoices.map((choice) => (
            <li key={choice.door}>
              <Link
                href={choice.href}
                className="group flex h-full flex-col rounded-lg border border-line bg-paper p-6 transition-colors duration-150 hover:border-ink-soft"
              >
                <span className="font-serif text-h3">{choice.label}</span>
                <span className="mt-3 text-ink-soft">{choice.who}</span>
                <span className="mt-4 text-small text-ink-soft">{choice.time}</span>
                <span className="mt-6 font-medium text-teal group-hover:underline">
                  Start <span aria-hidden>→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
