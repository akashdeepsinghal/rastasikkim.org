import { JsonLd } from "@/components/seo/json-ld";
import { ApplyBand } from "@/components/site/apply-band";
import { Tbc } from "@/components/site/fact";
import { Photo } from "@/components/site/photo";
import { Rich } from "@/components/site/rich";
import { CopyRow, Row, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { LastUpdated, StatusTag } from "@/components/site/status-tag";
import { facts, factUrl, tbc } from "@/content/facts";
import { rey as page } from "@/content/pages";
import { photoProps } from "@/content/photos";
import { pageMetadata } from "@/lib/seo/metadata";
import { reyPlaceSchema } from "@/lib/seo/schema";

export const metadata = pageMetadata({ ...page, ownOgImage: true });

export default function ReyPage() {
  const mapUrl = factUrl("reyMapUrl");
  return (
    <>
      <JsonLd data={reyPlaceSchema()} />
      <PageHeader path={page.path} eyebrow={page.eyebrow} title={page.heading} intro={page.intro}>
        <p className="mt-4 text-small text-ink-soft">
          <Rich copy={page.adminName} />
        </p>
      </PageHeader>
      <Rows>
        <Photo
          {...photoProps(page.lead)}
          aspect="16/9"
          className="mb-8"
          sizes="(min-width: 1200px) 1152px, calc(100vw - 48px)"
          priority
        />
        {page.groups.map((group) => (
          <Row key={group.heading} heading={group.heading}>
            <ul className="divide-y divide-line border-y border-line">
              {group.items.map((item) => (
                <li
                  key={item.name}
                  className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="flex flex-wrap items-center gap-3">
                    <span className="font-medium">{item.name}</span>
                    <StatusTag k={item.status} />
                  </span>
                  <LastUpdated k={item.status} />
                </li>
              ))}
            </ul>
          </Row>
        ))}
        <Row heading={page.gallery.heading}>
          <ul className="grid gap-4 sm:grid-cols-2">
            {page.gallery.photos.map((ref) => (
              <li key={ref.src}>
                <Photo {...photoProps(ref)} aspect="3/4" sizes="(min-width: 640px) 33vw, 100vw" />
              </li>
            ))}
          </ul>
        </Row>
        <CopyRow section={page.families} />
        <CopyRow section={page.travel} />
        <CopyRow section={page.permits} />
        <Row heading={page.map.heading}>
          {mapUrl ? (
            <a
              href={mapUrl}
              rel="noopener"
              target="_blank"
              className="inline-flex min-h-11 items-center gap-2 font-medium text-teal underline-offset-4 hover:underline"
            >
              {page.map.label} <span aria-hidden>↗</span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : (
            <Tbc>{tbc(facts.reyMapUrl.label)}</Tbc>
          )}
        </Row>
      </Rows>
      <ApplyBand door={page.door} />
    </>
  );
}
