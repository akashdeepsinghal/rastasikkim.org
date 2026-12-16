import { ApplyBand } from "@/components/site/apply-band";
import { MaybeTbc } from "@/components/site/fact";
import { Row, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { factText, isTbc } from "@/content/facts";
import { contact as page } from "@/content/pages";
import { trackClick } from "@/lib/analytics/track";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

const linkClass =
  "inline-flex min-h-11 items-center font-medium text-teal underline underline-offset-4";

/** A mailto: or tel: link once the fact is confirmed, otherwise its TBC marker. */
function ContactLink({ value, href }: { value: string; href: string }) {
  if (isTbc(value)) return <MaybeTbc value={value} />;
  const method = href.startsWith("tel:") ? "phone" : "email";
  return (
    <a href={href} className={linkClass} {...trackClick("contact_click", { method })}>
      {value}
    </a>
  );
}

export default function ContactPage() {
  const email = factText("contactEmail");
  const phone = factText("contactPhone");
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Rows>
        <Row heading={page.channels.heading}>
          <dl className="space-y-4">
            <div>
              <dt className="text-small text-ink-soft">Email</dt>
              <dd>
                <ContactLink value={email} href={`mailto:${email}`} />
              </dd>
            </div>
            <div>
              <dt className="text-small text-ink-soft">Phone</dt>
              <dd>
                <ContactLink value={phone} href={`tel:${phone.replace(/[^+\d]/g, "")}`} />
              </dd>
            </div>
          </dl>
        </Row>
      </Rows>
      <ApplyBand />
    </>
  );
}
