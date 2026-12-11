import { ApplyBand } from "@/components/site/apply-band";
import { FactList } from "@/components/site/fact-lists";
import { Photo } from "@/components/site/photo";
import { photoProps } from "@/content/photos";
import { CopyRow, Row, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { communityPage as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata(page);

export default function CommunityPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Rows>
        <Row heading={page.meetups.heading}>
          <FactList k="meetups" />
        </Row>
        <CopyRow section={page.met} />
        <ul className="grid gap-4 pb-8 sm:grid-cols-2">
          {page.photos.map((ref) => (
            <li key={typeof ref === "string" ? ref : ref.src}>
              <Photo {...photoProps(ref)} aspect="3/2" sizes="(min-width: 640px) 50vw, 100vw" />
            </li>
          ))}
        </ul>
      </Rows>
      <ApplyBand />
    </>
  );
}
