import Link from "next/link";

import { ApplyBand } from "@/components/site/apply-band";
import { FaqList } from "@/components/site/faq-list";
import { Row, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { faqGroups } from "@/content/faq";
import { faqPage as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

export default function FaqPage() {
  return (
    <>
      <PageHeader title={page.heading} intro={page.intro}>
        <nav aria-label="Question groups" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {faqGroups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`#${group.id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-small hover:border-ink-soft"
                >
                  {group.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageHeader>
      <Rows>
        {faqGroups.map((group) => (
          <Row key={group.id} id={group.id} heading={group.title}>
            <FaqList items={group.items} />
          </Row>
        ))}
      </Rows>
      <ApplyBand />
    </>
  );
}
