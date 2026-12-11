import { ApplyBand } from "@/components/site/apply-band";
import { Photo } from "@/components/site/photo";
import { CopyRow, Rows } from "@/components/site/rows";
import { PageHeader } from "@/components/site/section";
import { homestays as page } from "@/content/pages";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ ...page, ownOgImage: true });

export default function HomestaysPage() {
  return (
    <>
      <PageHeader path={page.path} eyebrow={page.eyebrow} title={page.heading} intro={page.intro} />
      <Rows>
        <CopyRow section={page.training} />
        <CopyRow section={page.commitment} />
        <CopyRow section={page.yakten}>
          <Photo subject="a Yakten host family, with their consent" aspect="3/2" className="mt-8" />
        </CopyRow>
        <CopyRow section={page.join} />
      </Rows>
      <ApplyBand door={page.door} />
    </>
  );
}
